import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStripeProvider, stripeSignatureHeader, verifyStripeSignature } from '../src/providers/stripe.ts'
import { createPaddleProvider, paddleSignatureHeader, verifyPaddleSignature } from '../src/providers/paddle.ts'
import { createMockProvider, mockSignature } from '../src/providers/mock.ts'
import { WebhookSignatureError, type FetchLike } from '../src/providers/types.ts'

const SECRET = 'whsec_test_secret'
const body = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { payment_status: 'paid', client_reference_id: 'ord_1', payment_intent: 'pi_1', amount_subtotal: 4900, currency: 'usd' } } })
const t = 1_800_000_000

test('stripe: accepts a valid signature', () => {
  verifyStripeSignature(body, stripeSignatureHeader(body, SECRET, t), SECRET, t)
})

test('stripe: accepts when one of several v1 signatures matches (secret rotation)', () => {
  const good = stripeSignatureHeader(body, SECRET, t)
  verifyStripeSignature(body, `${good},v1=${'0'.repeat(64)}`, SECRET, t)
  verifyStripeSignature(body, `t=${t},v1=${'0'.repeat(64)},${good.split(',')[1]}`, SECRET, t)
})

test('stripe: rejects a tampered body', () => {
  const h = stripeSignatureHeader(body, SECRET, t)
  assert.throws(() => verifyStripeSignature(body.replace('4900', '1'), h, SECRET, t), WebhookSignatureError)
})

test('stripe: rejects the wrong secret, a missing header and a malformed header', () => {
  assert.throws(() => verifyStripeSignature(body, stripeSignatureHeader(body, 'other', t), SECRET, t), WebhookSignatureError)
  assert.throws(() => verifyStripeSignature(body, undefined, SECRET, t), WebhookSignatureError)
  assert.throws(() => verifyStripeSignature(body, 'garbage', SECRET, t), WebhookSignatureError)
  assert.throws(() => verifyStripeSignature(body, stripeSignatureHeader(body, SECRET, t), '', t), WebhookSignatureError)
})

test('stripe: rejects replayed (old) and future timestamps', () => {
  assert.throws(() => verifyStripeSignature(body, stripeSignatureHeader(body, SECRET, t - 301), SECRET, t), /tolerance/)
  assert.throws(() => verifyStripeSignature(body, stripeSignatureHeader(body, SECRET, t + 301), SECRET, t), /tolerance/)
})

test('stripe: normalises paid, refund, dispute and other events', () => {
  const p = createStripeProvider({ secretKey: 'sk', webhookSecret: SECRET, automaticTax: false })
  const now = Math.floor(Date.now() / 1000)
  const hdr = (b: string) => ({ 'stripe-signature': stripeSignatureHeader(b, SECRET, now) })
  assert.deepEqual(p.parseWebhook(body, hdr(body)), { kind: 'paid', eventId: 'evt_1', orderId: 'ord_1', paymentRef: 'pi_1', subtotalCents: 4900, currency: 'USD' })

  const unpaid = body.replace('"paid"', '"unpaid"')
  assert.equal(p.parseWebhook(unpaid, hdr(unpaid)).kind, 'ignored')

  const refund = JSON.stringify({ id: 'evt_2', type: 'charge.refunded', data: { object: { payment_intent: 'pi_1', refunded: true, amount: 4900, amount_refunded: 4900 } } })
  assert.deepEqual(p.parseWebhook(refund, hdr(refund)), { kind: 'refunded', eventId: 'evt_2', paymentRef: 'pi_1', full: true })

  const dispute = JSON.stringify({ id: 'evt_3', type: 'charge.dispute.created', data: { object: { payment_intent: 'pi_1' } } })
  assert.equal(p.parseWebhook(dispute, hdr(dispute)).kind, 'disputed')

  const other = JSON.stringify({ id: 'evt_4', type: 'customer.created', data: { object: {} } })
  assert.equal(p.parseWebhook(other, hdr(other)).kind, 'ignored')
})

test('stripe: createCheckout sends server-side prices and returns the hosted URL', async () => {
  let sent = ''
  const fetch: FetchLike = async (_url, init) => {
    sent = init.body ?? ''
    return { ok: true, status: 200, json: async () => ({ id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' }), text: async () => '' }
  }
  const p = createStripeProvider({ secretKey: 'sk_test', webhookSecret: SECRET, automaticTax: true, fetch })
  const out = await p.createCheckout({ orderId: 'ord_1', email: 'a@b.co', currency: 'USD', successUrl: 'https://s/ok', cancelUrl: 'https://s/no', lines: [{ product: 'guard', plan: 'single', name: 'Guard — Single', description: 'x', priceCents: 4900, currency: 'USD' }] })
  assert.equal(out.url, 'https://checkout.stripe.com/c/pay/cs_1')
  const params = new URLSearchParams(sent)
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '4900')
  assert.equal(params.get('client_reference_id'), 'ord_1')
  assert.equal(params.get('automatic_tax[enabled]'), 'true')
  assert.equal(params.get('line_items[0][price_data][product_data][tax_code]'), 'txcd_10202000')
})

test('paddle: verifies ts/h1 signatures', () => {
  const pb = JSON.stringify({ event_id: 'evt_p1', event_type: 'transaction.completed', data: { id: 'txn_1', custom_data: { order_id: 'ord_9' }, currency_code: 'USD' } })
  verifyPaddleSignature(pb, paddleSignatureHeader(pb, SECRET, t), SECRET, t)
  assert.throws(() => verifyPaddleSignature(pb + ' ', paddleSignatureHeader(pb, SECRET, t), SECRET, t), WebhookSignatureError)
  assert.throws(() => verifyPaddleSignature(pb, paddleSignatureHeader(pb, 'x', t), SECRET, t), WebhookSignatureError)
  assert.throws(() => verifyPaddleSignature(pb, paddleSignatureHeader(pb, SECRET, t - 1000), SECRET, t), /tolerance/)
  assert.throws(() => verifyPaddleSignature(pb, 'ts=;h1=', SECRET, t), WebhookSignatureError)
})

test('paddle: normalises completed transactions and approved refunds', () => {
  const p = createPaddleProvider({ apiKey: 'k', webhookSecret: SECRET, sandbox: true })
  const now = Math.floor(Date.now() / 1000)
  const hdr = (b: string) => ({ 'paddle-signature': paddleSignatureHeader(b, SECRET, now) })
  const paid = JSON.stringify({ event_id: 'evt_p1', event_type: 'transaction.completed', data: { id: 'txn_1', custom_data: { order_id: 'ord_9' }, currency_code: 'usd' } })
  assert.deepEqual(p.parseWebhook(paid, hdr(paid)), { kind: 'paid', eventId: 'evt_p1', orderId: 'ord_9', paymentRef: 'txn_1', currency: 'USD' })
  const refund = JSON.stringify({ event_id: 'evt_p2', event_type: 'adjustment.updated', data: { action: 'refund', status: 'approved', type: 'full', transaction_id: 'txn_1' } })
  assert.deepEqual(p.parseWebhook(refund, hdr(refund)), { kind: 'refunded', eventId: 'evt_p2', paymentRef: 'txn_1', full: true })
  const pending = JSON.stringify({ event_id: 'evt_p3', event_type: 'adjustment.created', data: { action: 'refund', status: 'pending_approval', transaction_id: 'txn_1' } })
  assert.equal(p.parseWebhook(pending, hdr(pending)).kind, 'ignored')
})

test('paddle: createCheckout returns the transaction checkout URL', async () => {
  let sent: Record<string, unknown> = {}
  const fetch: FetchLike = async (url, init) => {
    assert.match(url, /sandbox-api\.paddle\.com\/transactions$/)
    sent = JSON.parse(init.body ?? '{}')
    return { ok: true, status: 201, json: async () => ({ data: { id: 'txn_1', checkout: { url: 'https://shop.test/checkout/pay/?_ptxn=txn_1' } } }), text: async () => '' }
  }
  const p = createPaddleProvider({ apiKey: 'k', webhookSecret: SECRET, sandbox: true, fetch })
  const out = await p.createCheckout({ orderId: 'ord_1', email: 'a@b.co', currency: 'USD', successUrl: 's', cancelUrl: 'c', lines: [{ product: 'guard', plan: 'single', name: 'Guard', description: 'd', priceCents: 4900, currency: 'USD' }] })
  assert.equal(out.sessionId, 'txn_1')
  assert.deepEqual((sent.custom_data as Record<string, string>).order_id, 'ord_1')
  const item = (sent.items as { price: { unit_price: { amount: string } } }[])[0]
  assert.equal(item.price.unit_price.amount, '4900')
})

test('mock: rejects unsigned or tampered events', () => {
  const p = createMockProvider({ webhookSecret: 'm', siteUrl: 'https://s' })
  const ev = JSON.stringify({ id: 'e', type: 'payment.succeeded', order_id: 'o', payment_ref: 'p' })
  assert.equal(p.parseWebhook(ev, { 'x-mock-signature': mockSignature(ev, 'm') }).kind, 'paid')
  assert.throws(() => p.parseWebhook(ev, {}), WebhookSignatureError)
  assert.throws(() => p.parseWebhook(ev, { 'x-mock-signature': mockSignature(ev, 'other') }), WebhookSignatureError)
})
