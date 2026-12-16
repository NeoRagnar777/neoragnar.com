/* The provider-neutral heart of the shop:
   order → (provider checkout) → payment event → licenses → delivery → email,
   plus license self-service and the verification endpoint used by the EA.
   Protocol details: docs/LICENSING-AND-DELIVERY.md. */

import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { KeyObject } from 'node:crypto'
import type { Catalog, CatalogPlan } from './catalog.ts'
import { findSellable } from './catalog.ts'
import { newLicenseKey, normaliseKey, randomId, readToken, sha256Hex, signEnvelope, signToken, safeEqual } from './crypto.ts'
import { tx, type DB } from './db.ts'
import type { Mailer } from './mail.ts'
import type { PaymentEvent, PaymentProvider } from './providers/types.ts'

export type StoreContext = {
  db: DB
  catalog: Catalog
  provider: PaymentProvider
  mailer: Mailer
  siteUrl: string
  filesDir: string
  tokenSecret: string
  signingKey: KeyObject | null
  leaseHours: number
  autoBindOnFirstUse: boolean
  downloadLinkMinutes: number
  /** Injectable clock for tests. */
  now?: () => Date
}

export class StoreError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const clock = (ctx: StoreContext) => (ctx.now ? ctx.now() : new Date())
const iso = (d: Date) => d.toISOString()
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/
export const ACCOUNT_RE = /^\d{3,20}$/

export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase()
}

/* =========================================================================
   ORDERS
   ========================================================================= */

type Rules = Pick<CatalogPlan, 'termDays' | 'liveAccounts' | 'demoAccounts' | 'accountChangesPerYear' | 'updatesDays'>

export type CheckoutRequest = { email: string; items: { product: string; plan: string }[] }

export async function startCheckout(ctx: StoreContext, req: CheckoutRequest) {
  const email = normaliseEmail(String(req.email ?? ''))
  if (!EMAIL_RE.test(email)) throw new StoreError(400, 'invalid_email', 'Enter a valid email address.')
  if (!Array.isArray(req.items) || req.items.length === 0) throw new StoreError(400, 'empty_cart', 'Your cart is empty.')
  if (req.items.length > 10) throw new StoreError(400, 'too_many_items', 'Too many items in one order.')

  const seen = new Set<string>()
  const lines = req.items.map((item) => {
    const found = findSellable(ctx.catalog, String(item.product), String(item.plan))
    if (!found) throw new StoreError(400, 'not_for_sale', `"${item.product}" is not available to buy.`)
    const k = `${found.product.slug}:${found.plan.id}`
    if (seen.has(k)) throw new StoreError(400, 'duplicate_item', 'The same license is in the cart twice.')
    seen.add(k)
    return found
  })
  const currencies = new Set(lines.map((l) => l.plan.currency))
  if (currencies.size !== 1) throw new StoreError(400, 'mixed_currency', 'All items must use the same currency.')
  const currency = lines[0].plan.currency

  const orderId = randomId('ord', 9)
  const accessToken = randomId('at', 24)
  const subtotal = lines.reduce((sum, l) => sum + l.plan.priceCents, 0)

  tx(ctx.db, () => {
    ctx.db
      .prepare(
        `INSERT INTO orders (id, email, status, provider, currency, subtotal_cents, access_hash, created_at)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?)`,
      )
      .run(orderId, email, ctx.provider.id, currency, subtotal, sha256Hex(accessToken), iso(clock(ctx)))
    const ins = ctx.db.prepare(
      `INSERT INTO order_items (order_id, product, product_name, plan, plan_name, price_cents, rules) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const { product, plan } of lines) {
      const rules: Rules = {
        termDays: plan.termDays,
        liveAccounts: plan.liveAccounts,
        demoAccounts: plan.demoAccounts,
        accountChangesPerYear: plan.accountChangesPerYear,
        updatesDays: plan.updatesDays,
      }
      ins.run(orderId, product.slug, product.name, plan.id, plan.name, plan.priceCents, JSON.stringify(rules))
    }
  })

  const successUrl = `${ctx.siteUrl}/checkout/success/#order=${orderId}&t=${accessToken}`
  const cancelUrl = `${ctx.siteUrl}/checkout/cancelled/`
  const session = await ctx.provider.createCheckout({
    orderId,
    email,
    currency,
    successUrl,
    cancelUrl,
    lines: lines.map(({ product, plan }) => ({
      product: product.slug,
      plan: plan.id,
      name: `${product.name} — ${plan.name}`,
      description: describeRules(plan),
      priceCents: plan.priceCents,
      currency: plan.currency,
    })),
  })
  ctx.db.prepare('UPDATE orders SET provider_session = ? WHERE id = ?').run(session.sessionId, orderId)
  return { orderId, accessToken, checkoutUrl: session.url }
}

function describeRules(r: Rules): string {
  const term = r.termDays ? `${r.termDays}-day license` : 'Lifetime license'
  const demo = r.demoAccounts < 0 ? 'unlimited demo accounts' : `${r.demoAccounts} demo account(s)`
  return `${term} · ${r.liveAccounts} live MT5 account(s) · ${demo}`
}

type OrderRow = {
  id: string
  email: string
  status: string
  provider: string
  provider_payment: string | null
  currency: string
  subtotal_cents: number
  access_hash: string
  created_at: string
  paid_at: string | null
}

type ItemRow = {
  id: number
  order_id: string
  product: string
  product_name: string
  plan: string
  plan_name: string
  price_cents: number
  rules: string
  license_id: string | null
}

export type LicenseRow = {
  id: string
  key: string
  order_id: string | null
  email: string
  product: string
  plan: string
  status: 'active' | 'revoked'
  max_live: number
  max_demo: number
  change_limit: number
  expires_at: string | null
  updates_until: string | null
  created_at: string
  revoked_at: string | null
  revoke_reason: string | null
}

type ActivationRow = { id: number; account: string; kind: 'live' | 'demo'; server: string | null; created_at: string; last_seen_at: string | null }

/* =========================================================================
   PAYMENT EVENTS (from webhooks)
   ========================================================================= */

export type EventOutcome = 'processed' | 'duplicate' | 'ignored'

export async function handlePaymentEvent(ctx: StoreContext, event: PaymentEvent): Promise<EventOutcome> {
  const eventKey = `${ctx.provider.id}:${event.eventId}`
  /** Records the event inside the caller's transaction; false if it was seen before.
      If processing throws, the transaction rolls back and the provider's retry is processed again. */
  const firstTime = () =>
    ctx.db
      .prepare('INSERT OR IGNORE INTO webhook_events (id, provider, type, received_at) VALUES (?, ?, ?, ?)')
      .run(eventKey, ctx.provider.id, event.kind, iso(clock(ctx))).changes > 0

  if (event.kind === 'ignored') return tx(ctx.db, firstTime) ? 'ignored' : 'duplicate'

  if (event.kind === 'paid') {
    const result = tx(ctx.db, () => {
      if (!firstTime()) return 'duplicate' as const
      const order = ctx.db.prepare('SELECT * FROM orders WHERE id = ?').get(event.orderId) as OrderRow | undefined
      if (!order) throw new StoreError(404, 'unknown_order', `payment for unknown order ${event.orderId}`)
      if (order.status === 'paid') return 'already-paid' as const
      if (order.status !== 'pending') throw new StoreError(409, 'order_state', `order ${order.id} is ${order.status}`)
      if (event.currency && event.currency !== order.currency)
        throw new StoreError(409, 'currency_mismatch', `order ${order.id}: paid in ${event.currency}, expected ${order.currency}`)
      if (event.subtotalCents !== undefined && event.subtotalCents < order.subtotal_cents)
        throw new StoreError(409, 'amount_mismatch', `order ${order.id}: paid ${event.subtotalCents}, expected ${order.subtotal_cents}`)

      const paidAt = clock(ctx)
      ctx.db
        .prepare(`UPDATE orders SET status = 'paid', paid_at = ?, provider_payment = ? WHERE id = ?`)
        .run(iso(paidAt), event.paymentRef, order.id)

      const items = ctx.db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id) as ItemRow[]
      const licenses = items.map((item) => issueLicense(ctx, order, item, paidAt))
      return { order, licenses }
    })
    if (result === 'duplicate') return 'duplicate'
    if (result === 'already-paid') return 'ignored'
    // Email failure must not undo a paid order; the buyer can still use the success page / My purchases.
    try {
      await sendDeliveryEmail(ctx, result.order, result.licenses)
    } catch (err) {
      console.error(`delivery email for ${result.order.id} failed:`, (err as Error).message)
    }
    return 'processed'
  }

  return tx(ctx.db, () => {
    if (!firstTime()) return 'duplicate' as const
    const order = (
      event.orderId
        ? ctx.db.prepare('SELECT * FROM orders WHERE id = ?').get(event.orderId)
        : ctx.db.prepare('SELECT * FROM orders WHERE provider_payment = ?').get(event.paymentRef ?? '')
    ) as OrderRow | undefined
    if (!order) return 'ignored' as const

    if (event.kind === 'refunded') {
      if (!event.full) return 'ignored' as const // partial refund: the owner decides manually
      ctx.db.prepare(`UPDATE orders SET status = 'refunded', refunded_at = ? WHERE id = ?`).run(iso(clock(ctx)), order.id)
      revokeOrderLicenses(ctx, order.id, 'refunded')
      return 'processed' as const
    }
    // disputed
    revokeOrderLicenses(ctx, order.id, 'payment disputed')
    return 'processed' as const
  })
}

function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86_400_000)
}

function issueLicense(ctx: StoreContext, order: OrderRow, item: ItemRow, paidAt: Date): LicenseRow {
  const rules = JSON.parse(item.rules) as Rules
  const lic: LicenseRow = {
    id: randomId('lic', 9),
    key: newLicenseKey(),
    order_id: order.id,
    email: order.email,
    product: item.product,
    plan: item.plan,
    status: 'active',
    max_live: rules.liveAccounts,
    max_demo: rules.demoAccounts,
    change_limit: rules.accountChangesPerYear,
    expires_at: rules.termDays ? iso(addDays(paidAt, rules.termDays)) : null,
    updates_until: rules.updatesDays ? iso(addDays(paidAt, rules.updatesDays)) : null,
    created_at: iso(paidAt),
    revoked_at: null,
    revoke_reason: null,
  }
  ctx.db
    .prepare(
      `INSERT INTO licenses (id, key, order_id, email, product, plan, status, max_live, max_demo, change_limit, expires_at, updates_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
    )
    .run(lic.id, lic.key, lic.order_id, lic.email, lic.product, lic.plan, lic.max_live, lic.max_demo, lic.change_limit, lic.expires_at, lic.updates_until, lic.created_at)
  ctx.db.prepare('UPDATE order_items SET license_id = ? WHERE id = ?').run(lic.id, item.id)
  return lic
}

export function revokeOrderLicenses(ctx: StoreContext, orderId: string, reason: string): number {
  return Number(
    ctx.db
      .prepare(`UPDATE licenses SET status = 'revoked', revoked_at = ?, revoke_reason = ? WHERE order_id = ? AND status = 'active'`)
      .run(iso(clock(ctx)), reason, orderId).changes,
  )
}

export function revokeLicense(ctx: StoreContext, key: string, reason: string): boolean {
  return (
    ctx.db
      .prepare(`UPDATE licenses SET status = 'revoked', revoked_at = ?, revoke_reason = ? WHERE key = ? AND status = 'active'`)
      .run(iso(clock(ctx)), reason, normaliseKey(key)).changes > 0
  )
}

async function sendDeliveryEmail(ctx: StoreContext, order: OrderRow, licenses: LicenseRow[]) {
  const names = new Map(
    (ctx.db.prepare('SELECT product, product_name, plan_name FROM order_items WHERE order_id = ?').all(order.id) as ItemRow[]).map(
      (i) => [i.product, `${i.product_name} — ${i.plan_name}`],
    ),
  )
  const lines = licenses.map((l) => `• ${names.get(l.product) ?? l.product}\n  License key: ${l.key}\n  ${expiryText(l)}`)
  const text = [
    `Thank you for your order ${order.id}.`,
    '',
    'Your license keys:',
    ...lines,
    '',
    'Download the files and manage which MT5 accounts each key is bound to here:',
    `${ctx.siteUrl}/purchases/`,
    '(Sign in there with this email address and a license key.)',
    '',
    `How to install: ${ctx.siteUrl}/learn/install-an-expert-advisor-in-mt5/`,
    '',
    'Your payment receipt is sent separately by the payment provider.',
    'Keep your license key private: anyone with it can bind the license to their account.',
    '',
    `Questions: ${ctx.siteUrl}/support/`,
  ].join('\n')
  await ctx.mailer.send({ to: order.email, subject: `Your license keys — order ${order.id}`, text })
}

function expiryText(l: LicenseRow): string {
  return l.expires_at ? `Valid until ${l.expires_at.slice(0, 10)}` : 'Lifetime license'
}

/* =========================================================================
   BUYER VIEWS: order page (after checkout) and license self-service
   ========================================================================= */

export type DownloadFile = { name: string; version: string; size: number; url: string }

export type LicenseView = {
  id: string
  key: string
  product: string
  productName: string
  plan: string
  status: 'active' | 'revoked' | 'expired'
  expiresAt: string | null
  updatesUntil: string | null
  maxLive: number
  maxDemo: number
  accounts: { account: string; kind: 'live' | 'demo'; server: string | null; since: string; lastSeen: string | null }[]
  changes: { used: number; limit: number; resetsAt: string | null }
  downloads: DownloadFile[]
}

export function licenseStatus(ctx: StoreContext, l: LicenseRow): LicenseView['status'] {
  if (l.status === 'revoked') return 'revoked'
  if (l.expires_at && new Date(l.expires_at) <= clock(ctx)) return 'expired'
  return 'active'
}

function activeActivations(ctx: StoreContext, licenseId: string): ActivationRow[] {
  return ctx.db
    .prepare('SELECT * FROM activations WHERE license_id = ? AND released_at IS NULL ORDER BY id')
    .all(licenseId) as ActivationRow[]
}

function changesInWindow(ctx: StoreContext, licenseId: string): { used: number; oldest: string | null } {
  const since = iso(addDays(clock(ctx), -365))
  const rows = ctx.db
    .prepare(`SELECT at FROM account_changes WHERE license_id = ? AND action = 'release' AND at > ? ORDER BY at`)
    .all(licenseId, since) as { at: string }[]
  return { used: rows.length, oldest: rows[0]?.at ?? null }
}

function toView(ctx: StoreContext, l: LicenseRow): LicenseView {
  const product = ctx.catalog.get(l.product)
  const status = licenseStatus(ctx, l)
  const ch = changesInWindow(ctx, l.id)
  return {
    id: l.id,
    key: l.key,
    product: l.product,
    productName: product?.name ?? l.product,
    plan: l.plan,
    status,
    expiresAt: l.expires_at,
    updatesUntil: l.updates_until,
    maxLive: l.max_live,
    maxDemo: l.max_demo,
    accounts: activeActivations(ctx, l.id).map((a) => ({
      account: a.account,
      kind: a.kind,
      server: a.server,
      since: a.created_at,
      lastSeen: a.last_seen_at,
    })),
    changes: { used: ch.used, limit: l.change_limit, resetsAt: ch.oldest ? iso(addDays(new Date(ch.oldest), 365)) : null },
    downloads: status === 'revoked' ? [] : downloadsFor(ctx, l),
  }
}

export function getOrderForBuyer(ctx: StoreContext, orderId: string, accessToken: string) {
  const order = ctx.db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as OrderRow | undefined
  if (!order || !safeEqual(order.access_hash, sha256Hex(accessToken)))
    throw new StoreError(404, 'not_found', 'Order not found.')
  const items = ctx.db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id) as ItemRow[]
  const licenses = (ctx.db.prepare('SELECT * FROM licenses WHERE order_id = ?').all(order.id) as LicenseRow[]).map((l) =>
    toView(ctx, l),
  )
  return {
    id: order.id,
    status: order.status,
    email: order.email,
    currency: order.currency,
    subtotalCents: order.subtotal_cents,
    createdAt: order.created_at,
    paidAt: order.paid_at,
    items: items.map((i) => ({ product: i.product, productName: i.product_name, plan: i.plan, planName: i.plan_name, priceCents: i.price_cents })),
    licenses,
  }
}

/** Self-service sign-in: order email + one license key → every license bought with that email. */
export function lookupLicenses(ctx: StoreContext, emailInput: string, keyInput: string): LicenseView[] {
  const email = normaliseEmail(String(emailInput ?? ''))
  const key = normaliseKey(String(keyInput ?? ''))
  const lic = ctx.db.prepare('SELECT * FROM licenses WHERE key = ?').get(key) as LicenseRow | undefined
  if (!lic || !safeEqual(lic.email, email)) throw new StoreError(404, 'not_found', 'No license matches that email and key.')
  const all = ctx.db.prepare('SELECT * FROM licenses WHERE email = ? ORDER BY created_at').all(email) as LicenseRow[]
  return all.map((l) => toView(ctx, l))
}

function ownedLicense(ctx: StoreContext, emailInput: string, keyInput: string): LicenseRow {
  const email = normaliseEmail(String(emailInput ?? ''))
  const lic = ctx.db.prepare('SELECT * FROM licenses WHERE key = ?').get(normaliseKey(String(keyInput ?? ''))) as LicenseRow | undefined
  if (!lic || !safeEqual(lic.email, email)) throw new StoreError(404, 'not_found', 'No license matches that email and key.')
  return lic
}

/* =========================================================================
   ACCOUNT BINDING
   ========================================================================= */

function bindInternal(ctx: StoreContext, lic: LicenseRow, account: string, kind: 'live' | 'demo', server: string | null) {
  const active = activeActivations(ctx, lic.id)
  const existing = active.find((a) => a.account === account)
  if (existing) return existing
  const used = active.filter((a) => a.kind === kind).length
  const max = kind === 'live' ? lic.max_live : lic.max_demo
  if (max >= 0 && used >= max)
    throw new StoreError(409, 'limit_reached', `All ${max} ${kind} account slot(s) on this license are in use. Release one first.`)
  const at = iso(clock(ctx))
  ctx.db
    .prepare('INSERT INTO activations (license_id, account, kind, server, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(lic.id, account, kind, server, at, null)
  ctx.db.prepare(`INSERT INTO account_changes (license_id, action, account, at) VALUES (?, 'bind', ?, ?)`).run(lic.id, account, at)
  return activeActivations(ctx, lic.id).find((a) => a.account === account)!
}

export function bindAccount(ctx: StoreContext, email: string, key: string, account: string, kind: 'live' | 'demo', server?: string) {
  if (!ACCOUNT_RE.test(account)) throw new StoreError(400, 'invalid_account', 'An MT5 account number is 3–20 digits.')
  if (kind !== 'live' && kind !== 'demo') throw new StoreError(400, 'invalid_kind', 'Account type must be live or demo.')
  const lic = ownedLicense(ctx, email, key)
  if (licenseStatus(ctx, lic) !== 'active') throw new StoreError(409, 'inactive', 'This license is not active.')
  tx(ctx.db, () => bindInternal(ctx, lic, account, kind, server?.slice(0, 80) || null))
  return toView(ctx, lic)
}

/** Releasing a bound account frees its slot and counts against the yearly change limit. */
export function releaseAccount(ctx: StoreContext, email: string, key: string, account: string) {
  const lic = ownedLicense(ctx, email, key)
  const act = activeActivations(ctx, lic.id).find((a) => a.account === account)
  if (!act) throw new StoreError(404, 'not_bound', 'That account is not bound to this license.')
  const { used } = changesInWindow(ctx, lic.id)
  if (used >= lic.change_limit)
    throw new StoreError(429, 'change_limit', `This license allows ${lic.change_limit} account change(s) per 365 days. Contact support if you need another.`)
  tx(ctx.db, () => {
    const at = iso(clock(ctx))
    ctx.db.prepare('UPDATE activations SET released_at = ? WHERE id = ?').run(at, act.id)
    ctx.db.prepare(`INSERT INTO account_changes (license_id, action, account, at) VALUES (?, 'release', ?, ?)`).run(lic.id, account, at)
  })
  return toView(ctx, lic)
}

/* =========================================================================
   VERIFICATION ENDPOINT (called by the EA) and offline certificates
   ========================================================================= */

export type VerifyRequest = {
  key: string
  product: string
  account: string
  kind: 'live' | 'demo'
  server?: string
  version?: string
  /** Random value chosen by the EA; echoed back inside the signed response. */
  nonce: string
}

export type VerifyPayload = {
  v: 1
  ok: boolean
  status: 'active' | 'revoked' | 'expired' | 'not_bound' | 'limit_reached' | 'unknown' | 'wrong_product'
  product: string
  account: string
  nonce: string
  iat: string
  /** Until when the EA may keep running without re-checking (offline grace). */
  lease_until: string | null
  expires_at: string | null
  message: string
}

export function verifyLicense(ctx: StoreContext, req: VerifyRequest): { envelope: string; payload: VerifyPayload } {
  if (!ctx.signingKey) throw new StoreError(503, 'not_configured', 'License signing key not configured.')
  const nonce = String(req.nonce ?? '').slice(0, 64)
  const account = String(req.account ?? '')
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(nonce)) throw new StoreError(400, 'invalid_nonce', 'nonce: 8–64 url-safe characters')
  if (!ACCOUNT_RE.test(account)) throw new StoreError(400, 'invalid_account', 'account: 3–20 digits')
  const kind = req.kind === 'demo' ? 'demo' : 'live'
  const nowD = clock(ctx)

  const base = { v: 1 as const, product: String(req.product ?? ''), account, nonce, iat: iso(nowD) }
  const respond = (p: Omit<VerifyPayload, keyof typeof base>) => {
    const payload: VerifyPayload = { ...base, ...p }
    return { payload, envelope: signEnvelope(ctx.signingKey!, 'NRV1', payload as unknown as Record<string, unknown>) }
  }

  const lic = ctx.db.prepare('SELECT * FROM licenses WHERE key = ?').get(normaliseKey(String(req.key ?? ''))) as LicenseRow | undefined
  if (!lic) return respond({ ok: false, status: 'unknown', lease_until: null, expires_at: null, message: 'Unknown license key.' })
  if (lic.product !== base.product)
    return respond({ ok: false, status: 'wrong_product', lease_until: null, expires_at: null, message: 'This key is for a different product.' })

  const status = licenseStatus(ctx, lic)
  if (status !== 'active')
    return respond({ ok: false, status, lease_until: null, expires_at: lic.expires_at, message: `License ${status}.` })

  let act = activeActivations(ctx, lic.id).find((a) => a.account === account)
  if (!act) {
    if (!ctx.autoBindOnFirstUse)
      return respond({ ok: false, status: 'not_bound', lease_until: null, expires_at: lic.expires_at, message: 'Bind this account on the My purchases page first.' })
    try {
      act = tx(ctx.db, () => bindInternal(ctx, lic, account, kind, req.server?.slice(0, 80) || null))
    } catch (err) {
      if (err instanceof StoreError && err.code === 'limit_reached')
        return respond({ ok: false, status: 'limit_reached', lease_until: null, expires_at: lic.expires_at, message: err.message })
      throw err
    }
  }
  ctx.db.prepare('UPDATE activations SET last_seen_at = ? WHERE id = ?').run(iso(nowD), act.id)

  let lease = addDays(nowD, ctx.leaseHours / 24)
  if (lic.expires_at && new Date(lic.expires_at) < lease) lease = new Date(lic.expires_at)
  return respond({ ok: true, status: 'active', lease_until: iso(lease), expires_at: lic.expires_at, message: 'OK' })
}

export type CertificatePayload = {
  v: 1
  lid: string
  product: string
  accounts: { account: string; kind: 'live' | 'demo' }[]
  expires_at: string | null
  updates_until: string | null
  iat: string
}

/** Offline-verifiable license certificate: the bound accounts, signed with Ed25519. */
export function issueCertificate(ctx: StoreContext, email: string, key: string): string {
  if (!ctx.signingKey) throw new StoreError(503, 'not_configured', 'License signing key not configured.')
  const lic = ownedLicense(ctx, email, key)
  if (licenseStatus(ctx, lic) !== 'active') throw new StoreError(409, 'inactive', 'This license is not active.')
  const accounts = activeActivations(ctx, lic.id).map((a) => ({ account: a.account, kind: a.kind }))
  if (accounts.length === 0) throw new StoreError(409, 'no_accounts', 'Bind at least one MT5 account first.')
  const payload: CertificatePayload = {
    v: 1,
    lid: lic.id,
    product: lic.product,
    accounts,
    expires_at: lic.expires_at,
    updates_until: lic.updates_until,
    iat: iso(clock(ctx)),
  }
  return signEnvelope(ctx.signingKey, 'NRL1', payload as unknown as Record<string, unknown>)
}

/* =========================================================================
   DOWNLOADS
   Files live OUTSIDE the website: FILES_DIR/<product>/<version>/<file>.
   Links are short-lived HMAC tokens; nothing is publicly listable.
   ========================================================================= */

type DownloadToken = { l: string; p: string; f: string; e: number }

function semverKey(v: string): number[] {
  return v.split(/[.-]/).map((x) => (Number.isFinite(Number(x)) ? Number(x) : 0))
}

function compareVersions(a: string, b: string): number {
  const ka = semverKey(a)
  const kb = semverKey(b)
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (ka[i] ?? 0) - (kb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

export function downloadsFor(ctx: StoreContext, lic: LicenseRow): DownloadFile[] {
  const dir = join(ctx.filesDir, lic.product)
  if (!existsSync(dir)) return []
  const releaseDates = new Map((ctx.catalog.get(lic.product)?.releases ?? []).map((r) => [r.version, r.date]))
  const versions = readdirSync(dir)
    .filter((v) => statSync(join(dir, v)).isDirectory())
    .filter((v) => {
      // Builds released after the update window are not included.
      if (!lic.updates_until) return true
      const released = releaseDates.get(v)
      return !released || released <= lic.updates_until.slice(0, 10)
    })
    .sort(compareVersions)
    .reverse()
  const exp = clock(ctx).getTime() + ctx.downloadLinkMinutes * 60_000
  return versions.flatMap((version) =>
    readdirSync(join(dir, version))
      .filter((f) => !f.startsWith('.') && statSync(join(dir, version, f)).isFile())
      .map((f) => ({
        name: f,
        version,
        size: statSync(join(dir, version, f)).size,
        url: `/api/download/${signToken(ctx.tokenSecret, { l: lic.id, p: lic.product, f: `${version}/${f}`, e: exp } satisfies DownloadToken)}`,
      })),
  )
}

/** Resolves a download token to an absolute file path, or throws. */
export function resolveDownload(ctx: StoreContext, token: string): { path: string; name: string } {
  const t = readToken<DownloadToken>(ctx.tokenSecret, token)
  if (!t || typeof t.e !== 'number' || t.e < clock(ctx).getTime()) throw new StoreError(410, 'expired', 'This download link has expired. Open My purchases for a fresh one.')
  const lic = ctx.db.prepare('SELECT * FROM licenses WHERE id = ?').get(t.l) as LicenseRow | undefined
  if (!lic || lic.product !== t.p || licenseStatus(ctx, lic) === 'revoked') throw new StoreError(403, 'forbidden', 'Not allowed.')
  const base = resolve(ctx.filesDir, lic.product)
  const path = resolve(base, t.f)
  if (!path.startsWith(base + sep) || !existsSync(path)) throw new StoreError(404, 'not_found', 'File not found.')
  return { path, name: t.f.split('/').pop()! }
}
