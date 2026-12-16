/* End-to-end over real HTTP with the mock provider:
   checkout → simulated provider webhook → order page → download → self-service → EA verify. */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp, resetRateLimits } from '../src/app.ts'
import type { Config } from '../src/config.ts'
import { openEnvelope } from '../src/crypto.ts'
import { mockSignature } from '../src/providers/mock.ts'
import { makeCtx, MOCK_SECRET } from './helpers.ts'

const { ctx, mailer, publicKey } = makeCtx()
const cfg = {
  env: 'test',
  trustProxy: false,
  mock: { webhookSecret: MOCK_SECRET },
  license: { publicKey },
  mail: { supportInbox: 'inbox@shop.test' },
  turnstileSecret: '',
} as unknown as Config

let server: Server
let base = ''
before(async () => {
  server = createServer(createApp({ ctx, cfg, db: ctx.db }))
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => server.close())

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

test('full purchase flow over HTTP', async () => {
  resetRateLimits()
  // terms must be accepted
  assert.equal((await post('/api/checkout', { email: 'e2e@example.com', items: [{ product: 'guard', plan: 'single' }] })).status, 400)

  const res = await post('/api/checkout', { email: 'e2e@example.com', acceptTerms: true, items: [{ product: 'guard', plan: 'single' }] })
  assert.equal(res.status, 201)
  const { orderId, accessToken, checkoutUrl } = (await res.json()) as { orderId: string; accessToken: string; checkoutUrl: string }
  assert.match(checkoutUrl, /\/checkout\/test\/\?session=/)

  const auth = { headers: { Authorization: `Bearer ${accessToken}` } }
  let order = (await (await fetch(`${base}/api/orders/${orderId}`, auth)).json()) as { status: string; licenses: { key: string; downloads: { url: string }[] }[] }
  assert.equal(order.status, 'pending')
  assert.equal((await fetch(`${base}/api/orders/${orderId}`)).status, 404, 'no token, no order')

  const done = await post('/api/mock/complete', { order: orderId, outcome: 'paid' })
  assert.equal(((await done.json()) as { outcome: string }).outcome, 'processed')

  order = (await (await fetch(`${base}/api/orders/${orderId}`, auth)).json()) as typeof order
  assert.equal(order.status, 'paid')
  const key = order.licenses[0].key
  assert.ok(mailer.sent.some((m) => m.text.includes(key)))

  const file = await fetch(base + order.licenses[0].downloads[0].url)
  assert.equal(file.status, 200)
  assert.match(file.headers.get('content-disposition') ?? '', /attachment; filename="Guard.ex5"/)
  assert.equal(await file.text(), 'binary 1.1.0')

  const lookup = await post('/api/licenses/lookup', { email: 'e2e@example.com', key })
  assert.equal(lookup.status, 200)
  const bind = await post('/api/licenses/bind', { email: 'e2e@example.com', key, account: '8080808', kind: 'live' })
  assert.equal(bind.status, 200)

  const v = await post('/api/v1/verify', { key, product: 'guard', account: '8080808', kind: 'live', nonce: 'e2e-nonce-0001' })
  const { envelope } = (await v.json()) as { envelope: string }
  const payload = openEnvelope<{ ok: boolean; nonce: string }>(publicKey, 'NRV1', envelope)
  assert.equal(payload?.ok, true)
  assert.equal(payload?.nonce, 'e2e-nonce-0001')

  const pk = (await (await fetch(`${base}/api/v1/public-key`)).json()) as { key: string }
  assert.equal(Buffer.from(pk.key, 'base64').length, 32)
})

test('webhook endpoint rejects a bad signature and accepts a good one', async () => {
  resetRateLimits()
  const res = await post('/api/checkout', { email: 'wh@example.com', acceptTerms: true, items: [{ product: 'guard', plan: 'single' }] })
  const { orderId } = (await res.json()) as { orderId: string }
  const raw = JSON.stringify({ id: 'evt_http_1', type: 'payment.succeeded', order_id: orderId, payment_ref: 'p1', subtotal_cents: 4900, currency: 'USD' })
  const bad = await fetch(`${base}/api/webhooks/mock`, { method: 'POST', headers: { 'x-mock-signature': 'nope' }, body: raw })
  assert.equal(bad.status, 400)
  const good = await fetch(`${base}/api/webhooks/mock`, { method: 'POST', headers: { 'x-mock-signature': mockSignature(raw, MOCK_SECRET) }, body: raw })
  assert.equal(good.status, 200)
  assert.equal(((await good.json()) as { outcome: string }).outcome, 'processed')
  const again = await fetch(`${base}/api/webhooks/mock`, { method: 'POST', headers: { 'x-mock-signature': mockSignature(raw, MOCK_SECRET) }, body: raw })
  assert.equal(((await again.json()) as { outcome: string }).outcome, 'duplicate')
  // webhooks for a provider that is not active are refused
  assert.equal((await fetch(`${base}/api/webhooks/stripe`, { method: 'POST', body: raw })).status, 404)
})

test('contact form: honeypot and too-fast submissions are silently dropped; real ones are delivered', async () => {
  resetRateLimits()
  const before = mailer.sent.length
  assert.equal((await post('/api/contact', { email: 'x@y.co', message: 'Hello there, a question', elapsedMs: 9000, website: 'spam.example' })).status, 202)
  assert.equal((await post('/api/contact', { email: 'x@y.co', message: 'Hello there, a question', elapsedMs: 200 })).status, 202)
  assert.equal(mailer.sent.length, before, 'bots produce no email')
  const ok = await post('/api/contact', { email: 'x@y.co', topic: 'install', message: 'How do I attach the tool to a chart?', elapsedMs: 9000 })
  assert.equal(ok.status, 202)
  const last = mailer.sent.at(-1)!
  assert.equal(last.to, 'inbox@shop.test')
  assert.equal(last.replyTo, 'x@y.co')
  assert.equal((await post('/api/contact', { email: 'bad', message: 'Hello there, a question', elapsedMs: 9000 })).status, 400)
})

test('notify-me sign-up needs consent and a known product', async () => {
  resetRateLimits()
  assert.equal((await post('/api/notify', { email: 'n@y.co', product: 'later', elapsedMs: 5000 })).status, 400)
  assert.equal((await post('/api/notify', { email: 'n@y.co', product: 'nope', consent: true, elapsedMs: 5000 })).status, 400)
  assert.equal((await post('/api/notify', { email: 'n@y.co', product: 'later', consent: true, elapsedMs: 5000 })).status, 202)
  const n = ctx.db.prepare('SELECT COUNT(*) AS n FROM notify_signups').get() as { n: number }
  assert.equal(n.n, 1)
})

test('rate limiting kicks in', async () => {
  resetRateLimits()
  let last = 0
  for (let i = 0; i < 7; i++) last = (await post('/api/contact', { email: 'r@y.co', message: 'rate limit test message', elapsedMs: 9000 })).status
  assert.equal(last, 429)
})
