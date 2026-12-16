/* Paddle Billing adapter — merchant of record.
   - Checkout: POST /transactions with non-catalog items (prices come from the
     repo). Paddle returns checkout.url = <your default payment link>?_ptxn=…;
     the site's /checkout/pay/ page loads Paddle.js, which opens the checkout.
   - Webhooks: "Paddle-Signature: ts=<unix>;h1=<hex>" where
     h1 = HMAC-SHA256(endpoint_secret, `${ts}:${raw_body}`). */

import { createHmac } from 'node:crypto'
import { safeEqual } from '../crypto.ts'
import {
  header,
  ProviderError,
  WebhookSignatureError,
  type CreateCheckoutInput,
  type FetchLike,
  type Headers,
  type PaymentEvent,
  type PaymentProvider,
} from './types.ts'

export const PADDLE_TOLERANCE_SECONDS = 300

export function verifyPaddleSignature(
  rawBody: string,
  sigHeader: string | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  tolerance = PADDLE_TOLERANCE_SECONDS,
): void {
  if (!secret) throw new WebhookSignatureError('webhook secret not configured')
  if (!sigHeader) throw new WebhookSignatureError('missing Paddle-Signature header')
  let ts = ''
  const signatures: string[] = []
  for (const part of sigHeader.split(';')) {
    const [k, v] = part.split('=', 2).map((s) => s.trim())
    if (k === 'ts') ts = v
    if (k === 'h1' && v) signatures.push(v)
  }
  if (!/^\d+$/.test(ts) || signatures.length === 0) throw new WebhookSignatureError('malformed signature header')
  if (Math.abs(nowSeconds - Number(ts)) > tolerance) throw new WebhookSignatureError('timestamp outside tolerance')
  const expected = createHmac('sha256', secret).update(`${ts}:${rawBody}`).digest('hex')
  if (!signatures.some((s) => safeEqual(s, expected))) throw new WebhookSignatureError('signature mismatch')
}

export function paddleSignatureHeader(rawBody: string, secret: string, ts = Math.floor(Date.now() / 1000)): string {
  const h1 = createHmac('sha256', secret).update(`${ts}:${rawBody}`).digest('hex')
  return `ts=${ts};h1=${h1}`
}

type PaddleData = Record<string, unknown> & {
  id?: string
  status?: string
  action?: string
  type?: string
  transaction_id?: string
  custom_data?: { order_id?: string } | null
  currency_code?: string
  details?: { totals?: { subtotal?: string; currency_code?: string } }
}

export function createPaddleProvider(opts: {
  apiKey: string
  webhookSecret: string
  sandbox: boolean
  fetch?: FetchLike
}): PaymentProvider {
  const doFetch: FetchLike = opts.fetch ?? (globalThis.fetch as unknown as FetchLike)
  const apiBase = opts.sandbox ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com'

  return {
    id: 'paddle',

    async createCheckout(input: CreateCheckoutInput) {
      if (!opts.apiKey) throw new ProviderError('PADDLE_API_KEY is not set')
      const body = {
        items: input.lines.map((line) => ({
          quantity: 1,
          price: {
            name: line.name,
            description: line.description,
            unit_price: { amount: String(line.priceCents), currency_code: line.currency.toUpperCase() },
            product: { name: line.name, tax_category: 'standard', custom_data: { product: line.product, plan: line.plan } },
          },
        })),
        currency_code: input.currency.toUpperCase(),
        custom_data: { order_id: input.orderId },
        collection_mode: 'automatic',
      }
      const res = await doFetch(`${apiBase}/transactions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as {
        data?: { id?: string; checkout?: { url?: string | null } }
        error?: { detail?: string }
      }
      const id = data.data?.id
      const url = data.data?.checkout?.url
      if (!res.ok || !id || !url)
        throw new ProviderError(
          `Paddle: ${data.error?.detail ?? (url === null ? 'no default payment link set in Paddle' : `HTTP ${res.status}`)}`,
        )
      return { url, sessionId: id }
    },

    parseWebhook(rawBody: string, headers: Headers): PaymentEvent {
      verifyPaddleSignature(rawBody, header(headers, 'paddle-signature'), opts.webhookSecret)
      const event = JSON.parse(rawBody) as { event_id: string; event_type: string; data: PaddleData }
      const d = event.data ?? {}

      switch (event.event_type) {
        case 'transaction.completed': {
          const orderId = d.custom_data?.order_id
          if (!orderId || !d.id) return { kind: 'ignored', eventId: event.event_id, type: 'transaction.completed:no-order' }
          // The transaction was created server-side with our own prices, so the
          // buyer cannot change them. Paddle totals may include tax depending on
          // the account's tax mode, so no amount comparison is made here.
          return {
            kind: 'paid',
            eventId: event.event_id,
            orderId,
            paymentRef: d.id,
            currency: (d.details?.totals?.currency_code ?? d.currency_code)?.toUpperCase(),
          }
        }
        case 'adjustment.created':
        case 'adjustment.updated': {
          if (d.action === 'refund' && d.status === 'approved')
            return { kind: 'refunded', eventId: event.event_id, paymentRef: d.transaction_id, full: d.type !== 'partial' }
          if (d.action === 'chargeback' || d.action === 'chargeback_warning')
            return { kind: 'disputed', eventId: event.event_id, paymentRef: d.transaction_id }
          return { kind: 'ignored', eventId: event.event_id, type: `${event.event_type}:${d.action}:${d.status}` }
        }
        default:
          return { kind: 'ignored', eventId: event.event_id, type: event.event_type }
      }
    },
  }
}
