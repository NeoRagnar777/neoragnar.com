/* HTTP routes. Plain node:http — no framework. nginx proxies /api/ here.

   Public API (same origin as the site):
     POST /api/checkout                 start an order → { orderId, accessToken, checkoutUrl }
     GET  /api/orders/:id               order + licenses + downloads (Authorization: Bearer <accessToken>)
     POST /api/licenses/lookup          { email, key } → licenses
     POST /api/licenses/bind            { email, key, account, kind, server? }
     POST /api/licenses/release         { email, key, account }
     POST /api/licenses/certificate     { email, key } → offline certificate
     GET  /api/download/:token          file download (short-lived token)
     POST /api/v1/verify                EA license check → signed envelope
     GET  /api/v1/public-key            Ed25519 public key (base64, raw 32 bytes)
     POST /api/webhooks/:provider       payment provider webhooks (raw body, signed)
     POST /api/contact                  support form
     POST /api/notify                   "notify me" sign-up
     GET  /api/health                   liveness
   Test only (PAYMENT_PROVIDER=mock):
     POST /api/mock/complete            simulate the provider's webhook */

import { createReadStream, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Config } from './config.ts'
import { randomId, rawPublicKeyB64, sha256Hex } from './crypto.ts'
import { now, type DB } from './db.ts'
import { mockSignature, type MockEvent } from './providers/mock.ts'
import { WebhookSignatureError, ProviderError, type FetchLike } from './providers/types.ts'
import {
  bindAccount,
  getOrderForBuyer,
  handlePaymentEvent,
  issueCertificate,
  lookupLicenses,
  normaliseEmail,
  releaseAccount,
  resolveDownload,
  startCheckout,
  StoreError,
  verifyLicense,
  type StoreContext,
} from './store.ts'

const MAX_BODY = 64 * 1024
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/

export type AppDeps = { ctx: StoreContext; cfg: Config; db: DB; fetch?: FetchLike }

/* ---- rate limiting: fixed window per IP and bucket ---------------------- */
const windows = new Map<string, { count: number; reset: number }>()
function limited(bucket: string, ip: string, max: number, windowMs: number): boolean {
  const key = `${bucket}:${ip}`
  const t = Date.now()
  const w = windows.get(key)
  if (!w || w.reset < t) {
    windows.set(key, { count: 1, reset: t + windowMs })
    if (windows.size > 50_000) for (const [k, v] of windows) if (v.reset < t) windows.delete(k)
    return false
  }
  w.count++
  return w.count > max
}
export function resetRateLimits() {
  windows.clear()
}

function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const real = req.headers['x-real-ip']
    if (typeof real === 'string' && real) return real
  }
  return req.socket.remoteAddress ?? 'unknown'
}

function send(res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) {
  const json = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extra,
  })
  res.end(json)
}

async function readBody(req: IncomingMessage): Promise<string> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > MAX_BODY) throw new StoreError(413, 'too_large', 'Request too large.')
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const ct = req.headers['content-type'] ?? ''
  if (!ct.includes('application/json')) throw new StoreError(415, 'json_required', 'Send JSON.')
  const raw = await readBody(req)
  try {
    const v = JSON.parse(raw || '{}')
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error()
    return v as Record<string, unknown>
  } catch {
    throw new StoreError(400, 'bad_json', 'Malformed JSON.')
  }
}

/** Honeypot + minimum fill time + optional Cloudflare Turnstile. */
async function passesSpamChecks(deps: AppDeps, body: Record<string, unknown>, ip: string): Promise<boolean> {
  if (typeof body.website === 'string' && body.website.trim() !== '') return false // honeypot
  const elapsed = Number(body.elapsedMs)
  if (!Number.isFinite(elapsed) || elapsed < 2500) return false // filled faster than a human can
  if (!deps.cfg.turnstileSecret) return true
  const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : ''
  if (!token) return false
  const doFetch = deps.fetch ?? (globalThis.fetch as unknown as FetchLike)
  const res = await doFetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret: deps.cfg.turnstileSecret, response: token, remoteip: ip }).toString(),
  })
  const data = (await res.json()) as { success?: boolean }
  return data.success === true
}

const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function createApp(deps: AppDeps) {
  const { ctx, cfg, db } = deps

  return async function handle(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? '/', 'http://local')
    const path = url.pathname.replace(/\/+$/, '') || '/'
    const method = req.method ?? 'GET'
    const ip = clientIp(req, cfg.trustProxy)

    try {
      if (method === 'GET' && path === '/api/health') return send(res, 200, { ok: true, provider: ctx.provider.id })

      /* ---------------- webhooks (raw body, signature-checked) ---------- */
      const wh = /^\/api\/webhooks\/(stripe|paddle|mock)$/.exec(path)
      if (method === 'POST' && wh) {
        if (wh[1] !== ctx.provider.id) return send(res, 404, { error: 'provider_not_active' })
        const raw = await readBody(req)
        let event
        try {
          event = ctx.provider.parseWebhook(raw, req.headers)
        } catch (err) {
          if (err instanceof WebhookSignatureError) return send(res, 400, { error: 'bad_signature' })
          throw err
        }
        const outcome = await handlePaymentEvent(ctx, event)
        return send(res, 200, { received: true, outcome })
      }

      /* ---------------- checkout ---------------------------------------- */
      if (method === 'POST' && path === '/api/checkout') {
        if (limited('checkout', ip, 20, 10 * 60_000)) return send(res, 429, { error: 'rate_limited', message: 'Too many attempts. Try again in a few minutes.' })
        const body = await readJson(req)
        if (body.acceptTerms !== true)
          throw new StoreError(400, 'terms', 'Please confirm the terms of sale, refund policy and risk disclaimer.')
        const items = Array.isArray(body.items) ? (body.items as { product: string; plan: string }[]) : []
        const out = await startCheckout(ctx, { email: str(body.email, 254), items })
        return send(res, 201, out)
      }

      const orderMatch = /^\/api\/orders\/(ord_[A-Za-z0-9_-]+)$/.exec(path)
      if (method === 'GET' && orderMatch) {
        if (limited('orders', ip, 120, 10 * 60_000)) return send(res, 429, { error: 'rate_limited' })
        const auth = req.headers.authorization ?? ''
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
        return send(res, 200, getOrderForBuyer(ctx, orderMatch[1], token))
      }

      /* ---------------- license self-service ---------------------------- */
      if (method === 'POST' && path.startsWith('/api/licenses/')) {
        if (limited('licenses', ip, 30, 10 * 60_000)) return send(res, 429, { error: 'rate_limited', message: 'Too many attempts. Try again in a few minutes.' })
        const body = await readJson(req)
        const email = str(body.email, 254)
        const key = str(body.key, 64)
        switch (path) {
          case '/api/licenses/lookup':
            return send(res, 200, { licenses: lookupLicenses(ctx, email, key) })
          case '/api/licenses/bind':
            return send(res, 200, {
              license: bindAccount(ctx, email, key, str(body.account, 20), body.kind === 'demo' ? 'demo' : 'live', str(body.server, 80)),
            })
          case '/api/licenses/release':
            return send(res, 200, { license: releaseAccount(ctx, email, key, str(body.account, 20)) })
          case '/api/licenses/certificate':
            return send(res, 200, { certificate: issueCertificate(ctx, email, key) })
        }
      }

      const dl = /^\/api\/download\/([A-Za-z0-9_.-]+)$/.exec(path)
      if (method === 'GET' && dl) {
        const file = resolveDownload(ctx, dl[1])
        const size = statSync(file.path).size
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(size),
          'Content-Disposition': `attachment; filename="${file.name.replace(/[^A-Za-z0-9._-]/g, '_')}"`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        createReadStream(file.path).pipe(res)
        return
      }

      /* ---------------- EA verification --------------------------------- */
      if (method === 'POST' && path === '/api/v1/verify') {
        if (limited('verify', ip, 120, 60 * 60_000)) return send(res, 429, { error: 'rate_limited' })
        const body = await readJson(req)
        const out = verifyLicense(ctx, {
          key: str(body.key, 64),
          product: str(body.product, 64),
          account: str(body.account, 20),
          kind: body.kind === 'demo' ? 'demo' : 'live',
          server: str(body.server, 80),
          version: str(body.version, 32),
          nonce: str(body.nonce, 64),
        })
        return send(res, 200, { envelope: out.envelope })
      }

      if (method === 'GET' && path === '/api/v1/public-key') {
        if (!cfg.license.publicKey) return send(res, 503, { error: 'not_configured' })
        return send(res, 200, { alg: 'Ed25519', key: rawPublicKeyB64(cfg.license.publicKey) }, { 'Cache-Control': 'public, max-age=3600' })
      }

      /* ---------------- forms ------------------------------------------- */
      if (method === 'POST' && path === '/api/contact') {
        if (limited('contact', ip, 5, 15 * 60_000)) return send(res, 429, { error: 'rate_limited', message: 'Too many messages. Try again later.' })
        const body = await readJson(req)
        // Bots get a normal-looking success so they learn nothing.
        if (!(await passesSpamChecks(deps, body, ip))) return send(res, 202, { ok: true })
        const email = normaliseEmail(str(body.email, 254))
        const message = str(body.message, 5000)
        const topic = ['pre-sale', 'install', 'license', 'billing', 'bug', 'other'].includes(str(body.topic)) ? str(body.topic) : 'other'
        if (!EMAIL_RE.test(email)) throw new StoreError(400, 'invalid_email', 'Enter a valid email address.')
        if (message.length < 10) throw new StoreError(400, 'too_short', 'Please write a little more so we can help.')
        const orderRef = str(body.orderRef, 64) || null
        db.prepare('INSERT INTO contact_messages (topic, email, body, order_ref, created_at) VALUES (?, ?, ?, ?, ?)').run(
          topic,
          email,
          message,
          orderRef,
          now(),
        )
        if (cfg.mail.supportInbox) {
          await ctx.mailer.send({
            to: cfg.mail.supportInbox,
            replyTo: email,
            subject: `[support:${topic}] ${message.slice(0, 60).replace(/\s+/g, ' ')}`,
            text: `From: ${email}\nTopic: ${topic}\nOrder: ${orderRef ?? '—'}\n\n${message}`,
          })
        }
        return send(res, 202, { ok: true })
      }

      if (method === 'POST' && path === '/api/notify') {
        if (limited('notify', ip, 10, 15 * 60_000)) return send(res, 429, { error: 'rate_limited' })
        const body = await readJson(req)
        if (!(await passesSpamChecks(deps, body, ip))) return send(res, 202, { ok: true })
        const email = normaliseEmail(str(body.email, 254))
        const product = str(body.product, 64)
        if (!EMAIL_RE.test(email)) throw new StoreError(400, 'invalid_email', 'Enter a valid email address.')
        if (!ctx.catalog.get(product)) throw new StoreError(400, 'unknown_product', 'Unknown product.')
        if (body.consent !== true) throw new StoreError(400, 'consent', 'Please tick the box to agree to the launch email.')
        db.prepare('INSERT OR IGNORE INTO notify_signups (email, product, created_at, unsub_token) VALUES (?, ?, ?, ?)').run(
          email,
          product,
          now(),
          randomId('un', 12),
        )
        return send(res, 202, { ok: true })
      }

      /* ---------------- mock provider (local testing only) --------------- */
      if (method === 'POST' && path === '/api/mock/complete') {
        if (ctx.provider.id !== 'mock' || cfg.env === 'production') return send(res, 404, { error: 'not_found' })
        const body = await readJson(req)
        const orderId = str(body.order, 64)
        const outcome = str(body.outcome, 16)
        const order = db.prepare('SELECT subtotal_cents, currency FROM orders WHERE id = ?').get(orderId) as
          | { subtotal_cents: number; currency: string }
          | undefined
        if (!order) throw new StoreError(404, 'not_found', 'Order not found.')
        if (outcome !== 'paid') return send(res, 200, { ok: true, outcome: 'cancelled' })
        const event: MockEvent = {
          id: randomId('mock_evt'),
          type: 'payment.succeeded',
          order_id: orderId,
          payment_ref: `mock_pay_${sha256Hex(orderId).slice(0, 12)}`,
          subtotal_cents: order.subtotal_cents,
          currency: order.currency,
        }
        const raw = JSON.stringify(event)
        // Same path a real webhook takes: signature check → normalise → handle.
        const parsed = ctx.provider.parseWebhook(raw, { 'x-mock-signature': mockSignature(raw, cfg.mock.webhookSecret) })
        const result = await handlePaymentEvent(ctx, parsed)
        return send(res, 200, { ok: true, outcome: result })
      }

      return send(res, 404, { error: 'not_found' })
    } catch (err) {
      if (err instanceof StoreError) return send(res, err.status, { error: err.code, message: err.message })
      if (err instanceof ProviderError) {
        console.error(err.message)
        return send(res, 502, { error: 'provider_error', message: 'The payment provider could not start the checkout. Please try again.' })
      }
      console.error(err)
      return send(res, 500, { error: 'server_error', message: 'Something went wrong on our side.' })
    }
  }
}
