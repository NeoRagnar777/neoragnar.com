/* Runtime configuration, read once from environment variables.
   Every variable is documented in /.env.example. Secrets come ONLY from the
   environment (or an EnvironmentFile on the server) — never from the repo. */

import { createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export type ProviderId = 'mock' | 'stripe' | 'paddle'
export type MailTransportId = 'log' | 'resend' | 'postmark'

export type Config = {
  env: 'development' | 'production' | 'test'
  port: number
  host: string
  siteUrl: string
  dataDir: string
  filesDir: string
  productsDir: string
  allowDraftProducts: boolean
  trustProxy: boolean

  provider: ProviderId
  stripe: { secretKey: string; webhookSecret: string; automaticTax: boolean; apiBase: string }
  paddle: { apiKey: string; webhookSecret: string; sandbox: boolean }
  mock: { webhookSecret: string }

  license: {
    privateKey: KeyObject | null
    publicKey: KeyObject | null
    /** HMAC secret for download links and order access tokens. */
    tokenSecret: string
    /** How long a successful online verification lets the EA run offline. */
    leaseHours: number
    /** Bind a new account automatically on its first verification if a slot is free. */
    autoBindOnFirstUse: boolean
    downloadLinkMinutes: number
  }

  mail: {
    transport: MailTransportId
    from: string
    replyTo: string
    apiKey: string
    /** Where contact-form messages are delivered. Never shown on the site. */
    supportInbox: string
  }

  turnstileSecret: string
}

function str(name: string, fallback = ''): string {
  const v = process.env[name]
  return v === undefined || v === '' ? fallback : v.trim()
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name]
  if (v === undefined || v === '') return fallback
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())
}

function num(name: string, fallback: number): number {
  const v = Number(process.env[name])
  return Number.isFinite(v) && v > 0 ? v : fallback
}

/** Accepts a PEM string, a PEM with literal "\n", or a path to a PEM file. */
function loadKey(value: string, kind: 'private' | 'public'): KeyObject | null {
  if (!value) return null
  let pem = value.includes('BEGIN') ? value.replace(/\\n/g, '\n') : readFileSync(resolve(value), 'utf8')
  pem = pem.trim()
  return kind === 'private' ? createPrivateKey(pem) : createPublicKey(pem)
}

export function loadConfig(): Config {
  const env = (str('NODE_ENV', 'development') as Config['env']) || 'development'
  const root = resolve(import.meta.dirname, '..', '..')
  const dataDir = resolve(str('DATA_DIR', resolve(root, 'server', 'data')))

  const privateKey = loadKey(str('LICENSE_SIGNING_PRIVATE_KEY'), 'private')
  const publicKey = privateKey ? createPublicKey(privateKey) : loadKey(str('LICENSE_SIGNING_PUBLIC_KEY'), 'public')

  const cfg: Config = {
    env,
    port: num('PORT', 8787),
    host: str('HOST', '127.0.0.1'),
    siteUrl: str('SITE_URL', 'http://localhost:4321').replace(/\/$/, ''),
    dataDir,
    filesDir: resolve(str('FILES_DIR', resolve(dataDir, 'files'))),
    productsDir: resolve(str('PRODUCTS_DIR', resolve(root, 'src', 'content', 'products'))),
    allowDraftProducts: bool('ALLOW_DRAFT_PRODUCTS', env !== 'production'),
    trustProxy: bool('TRUST_PROXY', true),

    provider: (str('PAYMENT_PROVIDER', 'mock') as ProviderId),
    stripe: {
      secretKey: str('STRIPE_SECRET_KEY'),
      webhookSecret: str('STRIPE_WEBHOOK_SECRET'),
      automaticTax: bool('STRIPE_AUTOMATIC_TAX', false),
      apiBase: str('STRIPE_API_BASE', 'https://api.stripe.com'),
    },
    paddle: {
      apiKey: str('PADDLE_API_KEY'),
      webhookSecret: str('PADDLE_WEBHOOK_SECRET'),
      sandbox: bool('PADDLE_SANDBOX', true),
    },
    mock: { webhookSecret: str('MOCK_WEBHOOK_SECRET', 'mock-webhook-secret-for-local-testing-only') },

    license: {
      privateKey,
      publicKey,
      tokenSecret: str('TOKEN_SECRET'),
      leaseHours: num('LICENSE_LEASE_HOURS', 72),
      autoBindOnFirstUse: bool('LICENSE_AUTO_BIND', true),
      downloadLinkMinutes: num('DOWNLOAD_LINK_MINUTES', 30),
    },

    mail: {
      transport: (str('MAIL_TRANSPORT', 'log') as MailTransportId),
      from: str('MAIL_FROM'),
      replyTo: str('MAIL_REPLY_TO'),
      apiKey: str('MAIL_API_KEY'),
      supportInbox: str('SUPPORT_INBOX'),
    },

    turnstileSecret: str('TURNSTILE_SECRET_KEY'),
  }

  return cfg
}

/** Refuses to start production with missing secrets or a test provider. */
export function assertProductionReady(cfg: Config): void {
  if (cfg.env !== 'production') return
  const missing: string[] = []
  if (cfg.provider === 'mock') missing.push('PAYMENT_PROVIDER must be stripe or paddle in production')
  if (cfg.provider === 'stripe' && (!cfg.stripe.secretKey || !cfg.stripe.webhookSecret))
    missing.push('STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET')
  if (cfg.provider === 'paddle' && (!cfg.paddle.apiKey || !cfg.paddle.webhookSecret))
    missing.push('PADDLE_API_KEY and PADDLE_WEBHOOK_SECRET')
  if (!cfg.license.privateKey) missing.push('LICENSE_SIGNING_PRIVATE_KEY')
  if (cfg.license.tokenSecret.length < 32) missing.push('TOKEN_SECRET (32+ random characters)')
  if (cfg.mail.transport === 'log') missing.push('MAIL_TRANSPORT must be resend or postmark in production')
  if (!cfg.mail.from) missing.push('MAIL_FROM')
  if (!cfg.siteUrl.startsWith('https://')) missing.push('SITE_URL must be https:// in production')
  if (missing.length) throw new Error(`Not ready for production:\n - ${missing.join('\n - ')}`)
}
