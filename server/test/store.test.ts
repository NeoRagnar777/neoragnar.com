import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openEnvelope } from '../src/crypto.ts'
import {
  bindAccount,
  getOrderForBuyer,
  handlePaymentEvent,
  issueCertificate,
  lookupLicenses,
  releaseAccount,
  resolveDownload,
  revokeLicense,
  startCheckout,
  StoreError,
  verifyLicense,
  type CertificatePayload,
  type StoreContext,
  type VerifyPayload,
} from '../src/store.ts'
import { makeCtx } from './helpers.ts'

async function buy(ctx: StoreContext, items = [{ product: 'guard', plan: 'single' }], email = 'Buyer@Example.com') {
  const out = await startCheckout(ctx, { email, items })
  const outcome = await handlePaymentEvent(ctx, {
    kind: 'paid',
    eventId: `evt_${out.orderId}`,
    orderId: out.orderId,
    paymentRef: `pay_${out.orderId}`,
    subtotalCents: items.length === 1 && items[0].plan === 'single' ? 4900 : undefined,
    currency: 'USD',
  })
  return { ...out, outcome }
}

test('checkout: prices come from the catalog, never from the request', async () => {
  const { ctx } = makeCtx()
  const out = await startCheckout(ctx, { email: 'a@b.co', items: [{ product: 'guard', plan: 'single', price: 1 } as never] })
  const row = ctx.db.prepare('SELECT subtotal_cents, status, email FROM orders WHERE id = ?').get(out.orderId) as Record<string, unknown>
  assert.equal(row.subtotal_cents, 4900)
  assert.equal(row.status, 'pending')
  assert.match(out.checkoutUrl, /^https:\/\/shop\.test\/checkout\/test\//)
})

test('checkout: refuses unknown, unreleased, duplicate, mixed-currency and malformed requests', async () => {
  const { ctx } = makeCtx()
  const bad = async (req: Parameters<typeof startCheckout>[1], code: string) =>
    assert.rejects(startCheckout(ctx, req), (e: unknown) => e instanceof StoreError && e.code === code)
  await bad({ email: 'a@b.co', items: [{ product: 'nope', plan: 'single' }] }, 'not_for_sale')
  await bad({ email: 'a@b.co', items: [{ product: 'later', plan: 'single' }] }, 'not_for_sale')
  await bad({ email: 'a@b.co', items: [{ product: 'guard', plan: 'gold' }] }, 'not_for_sale')
  await bad({ email: 'a@b.co', items: [{ product: 'guard', plan: 'single' }, { product: 'guard', plan: 'single' }] }, 'duplicate_item')
  await bad({ email: 'a@b.co', items: [{ product: 'guard', plan: 'single' }, { product: 'euro', plan: 'single' }] }, 'mixed_currency')
  await bad({ email: 'not-an-email', items: [{ product: 'guard', plan: 'single' }] }, 'invalid_email')
  await bad({ email: 'a@b.co', items: [] }, 'empty_cart')
})

test('payment → licenses → delivery email → order page', async () => {
  const { ctx, mailer } = makeCtx()
  const { orderId, accessToken, outcome } = await buy(ctx, [
    { product: 'guard', plan: 'single' },
    { product: 'guard', plan: 'year' },
  ])
  assert.equal(outcome, 'processed')

  const order = getOrderForBuyer(ctx, orderId, accessToken)
  assert.equal(order.status, 'paid')
  assert.equal(order.email, 'buyer@example.com')
  assert.equal(order.licenses.length, 2)
  for (const l of order.licenses) assert.match(l.key, /^NR-[0-9A-Z]{5}(-[0-9A-Z]{5}){4}$/)
  const yearly = order.licenses.find((l) => l.plan === 'year')!
  assert.ok(yearly.expiresAt, 'term license has an expiry')
  assert.equal(order.licenses.find((l) => l.plan === 'single')!.expiresAt, null, 'lifetime license has none')

  assert.equal(mailer.sent.length, 1)
  assert.equal(mailer.sent[0].to, 'buyer@example.com')
  for (const l of order.licenses) assert.ok(mailer.sent[0].text.includes(l.key), 'email contains every key')

  // downloads: newest first, valid tokens
  const single = order.licenses.find((l) => l.plan === 'single')!
  assert.deepEqual(single.downloads.map((d) => d.version), ['1.1.0', '1.0.0'])
  const file = resolveDownload(ctx, single.downloads[0].url.split('/').pop()!)
  assert.equal(readFileSync(file.path, 'utf8'), 'binary 1.1.0')
})

test('order page needs the access token', async () => {
  const { ctx } = makeCtx()
  const { orderId } = await buy(ctx)
  assert.throws(() => getOrderForBuyer(ctx, orderId, 'at_wrong'), StoreError)
})

test('webhooks are idempotent: the same event twice issues licenses once', async () => {
  const { ctx, mailer } = makeCtx()
  const out = await startCheckout(ctx, { email: 'a@b.co', items: [{ product: 'guard', plan: 'single' }] })
  const ev = { kind: 'paid' as const, eventId: 'evt_same', orderId: out.orderId, paymentRef: 'pi_x', subtotalCents: 4900, currency: 'USD' }
  assert.equal(await handlePaymentEvent(ctx, ev), 'processed')
  assert.equal(await handlePaymentEvent(ctx, ev), 'duplicate')
  assert.equal(await handlePaymentEvent(ctx, { ...ev, eventId: 'evt_other' }), 'ignored', 'second paid event for a paid order')
  assert.equal((ctx.db.prepare('SELECT COUNT(*) AS n FROM licenses').get() as { n: number }).n, 1)
  assert.equal(mailer.sent.length, 1)
})

test('underpayment and wrong currency are refused and can be retried', async () => {
  const { ctx } = makeCtx()
  const out = await startCheckout(ctx, { email: 'a@b.co', items: [{ product: 'guard', plan: 'single' }] })
  await assert.rejects(handlePaymentEvent(ctx, { kind: 'paid', eventId: 'e1', orderId: out.orderId, paymentRef: 'p', subtotalCents: 100, currency: 'USD' }), /amount_mismatch|paid 100/)
  await assert.rejects(handlePaymentEvent(ctx, { kind: 'paid', eventId: 'e2', orderId: out.orderId, paymentRef: 'p', currency: 'EUR' }), /EUR/)
  // the failed event was rolled back, so a corrected retry of e1 is processed
  assert.equal(await handlePaymentEvent(ctx, { kind: 'paid', eventId: 'e1', orderId: out.orderId, paymentRef: 'p', subtotalCents: 4900, currency: 'USD' }), 'processed')
})

test('a full refund revokes the licenses; a partial refund does not', async () => {
  const { ctx } = makeCtx()
  const { orderId, accessToken } = await buy(ctx)
  assert.equal(await handlePaymentEvent(ctx, { kind: 'refunded', eventId: 'r0', paymentRef: `pay_${orderId}`, full: false }), 'ignored')
  assert.equal(getOrderForBuyer(ctx, orderId, accessToken).licenses[0].status, 'active')
  assert.equal(await handlePaymentEvent(ctx, { kind: 'refunded', eventId: 'r1', paymentRef: `pay_${orderId}`, full: true }), 'processed')
  const order = getOrderForBuyer(ctx, orderId, accessToken)
  assert.equal(order.status, 'refunded')
  assert.equal(order.licenses[0].status, 'revoked')
  assert.deepEqual(order.licenses[0].downloads, [])
})

test('license lookup needs the matching email and key', async () => {
  const { ctx } = makeCtx()
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  assert.equal(lookupLicenses(ctx, ' BUYER@example.com ', key.toLowerCase()).length, 1)
  assert.throws(() => lookupLicenses(ctx, 'someone@else.com', key), StoreError)
  assert.throws(() => lookupLicenses(ctx, 'buyer@example.com', 'NR-AAAAA-AAAAA-AAAAA-AAAAA-AAAAA'), StoreError)
})

test('binding respects live/demo slots and the yearly change limit', async () => {
  const { ctx } = makeCtx()
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  const email = 'buyer@example.com'

  bindAccount(ctx, email, key, '1001', 'live')
  assert.throws(() => bindAccount(ctx, email, key, '1002', 'live'), /slot/)
  // demo is unlimited on this plan
  for (const a of ['9001', '9002', '9003']) bindAccount(ctx, email, key, a, 'demo')
  assert.throws(() => bindAccount(ctx, email, key, '12', 'live'), /3–20 digits/)

  // two changes per year on this plan
  releaseAccount(ctx, email, key, '1001')
  bindAccount(ctx, email, key, '1002', 'live')
  releaseAccount(ctx, email, key, '1002')
  bindAccount(ctx, email, key, '1003', 'live')
  assert.throws(() => releaseAccount(ctx, email, key, '1003'), /2 account change/)
  const view = lookupLicenses(ctx, email, key)[0]
  assert.equal(view.changes.used, 2)
  assert.deepEqual(view.accounts.filter((a) => a.kind === 'live').map((a) => a.account), ['1003'])
})

test('the change limit resets after 365 days', async () => {
  let t = new Date('2027-01-01T00:00:00Z')
  const { ctx } = makeCtx({ now: () => t })
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  const email = 'buyer@example.com'
  bindAccount(ctx, email, key, '2001', 'live')
  releaseAccount(ctx, email, key, '2001')
  bindAccount(ctx, email, key, '2002', 'live')
  releaseAccount(ctx, email, key, '2002')
  bindAccount(ctx, email, key, '2003', 'live')
  assert.throws(() => releaseAccount(ctx, email, key, '2003'), StoreError)
  t = new Date('2028-01-02T00:00:00Z')
  releaseAccount(ctx, email, key, '2003')
})

test('verify: auto-binds the first account, signs the answer and echoes the nonce', async () => {
  const { ctx, publicKey } = makeCtx()
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  const req = { key, product: 'guard', account: '5551234', kind: 'live' as const, nonce: 'nonce-abcdef12' }

  const first = verifyLicense(ctx, req)
  const payload = openEnvelope<VerifyPayload>(publicKey, 'NRV1', first.envelope)
  assert.ok(payload, 'signature verifies with the public key')
  assert.equal(payload.ok, true)
  assert.equal(payload.nonce, 'nonce-abcdef12')
  assert.equal(payload.account, '5551234')
  assert.ok(payload.lease_until)

  // a second live account does not fit the single-account plan
  const second = verifyLicense(ctx, { ...req, account: '5559999' }).payload
  assert.equal(second.ok, false)
  assert.equal(second.status, 'limit_reached')

  // wrong product, unknown key
  assert.equal(verifyLicense(ctx, { ...req, product: 'euro' }).payload.status, 'wrong_product')
  assert.equal(verifyLicense(ctx, { ...req, key: 'NR-00000-00000-00000-00000-00000' }).payload.status, 'unknown')

  // a tampered envelope fails verification
  const [prefix, body, sig] = first.envelope.split('.')
  const forged = Buffer.from(JSON.stringify({ ...payload, account: '1' })).toString('base64url')
  assert.equal(openEnvelope(publicKey, 'NRV1', `${prefix}.${forged}.${sig}`), null)
  assert.ok(body)
})

test('verify: without auto-bind, unbound accounts are refused', async () => {
  const { ctx } = makeCtx()
  ctx.autoBindOnFirstUse = false
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  const p = verifyLicense(ctx, { key, product: 'guard', account: '777000', kind: 'live', nonce: 'nonce-12345678' }).payload
  assert.equal(p.status, 'not_bound')
})

test('verify: revoked and expired licenses fail; lease never outlives the license', async () => {
  let t = new Date('2027-03-01T00:00:00Z')
  const { ctx } = makeCtx({ now: () => t })
  const { orderId, accessToken } = await buy(ctx, [{ product: 'guard', plan: 'year' }])
  const lic = getOrderForBuyer(ctx, orderId, accessToken).licenses[0]
  const req = { key: lic.key, product: 'guard', account: '42424242', kind: 'live' as const, nonce: 'nonce-87654321' }

  t = new Date(new Date(lic.expiresAt!).getTime() - 3600_000) // one hour before expiry
  const near = verifyLicense(ctx, req).payload
  assert.equal(near.ok, true)
  assert.equal(near.lease_until, lic.expiresAt)

  t = new Date(new Date(lic.expiresAt!).getTime() + 1000)
  assert.equal(verifyLicense(ctx, req).payload.status, 'expired')

  t = new Date('2027-03-02T00:00:00Z')
  assert.ok(revokeLicense(ctx, lic.key, 'test'))
  assert.equal(verifyLicense(ctx, req).payload.status, 'revoked')
})

test('verify: rejects malformed nonce and account', async () => {
  const { ctx } = makeCtx()
  assert.throws(() => verifyLicense(ctx, { key: 'x', product: 'guard', account: '123456', kind: 'live', nonce: 'short' }), /nonce/)
  assert.throws(() => verifyLicense(ctx, { key: 'x', product: 'guard', account: 'abc', kind: 'live', nonce: 'nonce-12345678' }), /account/)
})

test('offline certificate lists the bound accounts and is signed', async () => {
  const { ctx, publicKey } = makeCtx()
  const { orderId, accessToken } = await buy(ctx)
  const key = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].key
  assert.throws(() => issueCertificate(ctx, 'buyer@example.com', key), /Bind at least one/)
  bindAccount(ctx, 'buyer@example.com', key, '31337', 'live')
  const cert = issueCertificate(ctx, 'buyer@example.com', key)
  const payload = openEnvelope<CertificatePayload>(publicKey, 'NRL1', cert)
  assert.ok(payload)
  assert.equal(payload.product, 'guard')
  assert.deepEqual(payload.accounts, [{ account: '31337', kind: 'live' }])
  assert.equal(payload.expires_at, null)
})

test('download tokens: tampering, expiry and path traversal are refused', async () => {
  let t = new Date('2027-07-01T00:00:00Z')
  const { ctx } = makeCtx({ now: () => t })
  const { orderId, accessToken } = await buy(ctx)
  const url = getOrderForBuyer(ctx, orderId, accessToken).licenses[0].downloads[0].url
  const token = url.split('/').pop()!

  const [body, mac] = token.split('.')
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString())
  const evil = Buffer.from(JSON.stringify({ ...payload, f: '../../../etc/passwd' })).toString('base64url')
  assert.throws(() => resolveDownload(ctx, `${evil}.${mac}`), StoreError)

  t = new Date(t.getTime() + 31 * 60_000)
  assert.throws(() => resolveDownload(ctx, token), /expired/)
})

test('update window: builds released after updates_until are not offered', async () => {
  const t = new Date('2027-01-10T00:00:00Z')
  const { ctx } = makeCtx({ now: () => t })
  // "year" plan: 100 days of updates → until 2027-04-20; 1.1.0 is dated 2027-06-01
  const { orderId, accessToken } = await buy(ctx, [{ product: 'guard', plan: 'year' }])
  const lic = getOrderForBuyer(ctx, orderId, accessToken).licenses[0]
  assert.deepEqual(lic.downloads.map((d) => d.version), ['1.0.0'])
})
