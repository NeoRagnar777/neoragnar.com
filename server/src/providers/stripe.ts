/* Stripe Checkout adapter.
   - Checkout: POST /v1/checkout/sessions with inline price_data (no products
     need to be created in the Stripe dashboard; prices come from the repo).
   - Webhooks: "Stripe-Signature: t=<unix>,v1=<hex>[,v1=…]" where
     v1 = HMAC-SHA256(endpoint_secret, `${t}.${raw_body}`).
   Works for a direct Stripe account and for Stripe Managed Payments (where
   Stripe/Link is the merchant of record) — see docs/PAYMENTS.md. */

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

export const STRIPE_TOLERANCE_SECONDS = 300

export function verifyStripeSignature(
  rawBody: string,
  sigHeader: string | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  tolerance = STRIPE_TOLERANCE_SECONDS,
): void {
  if (!secret) throw new WebhookSignatureError('webhook secret not configured')
  if (!sigHeader) throw new WebhookSignatureError('missing Stripe-Signature header')
  let timestamp = ''
  const signatures: string[] = []
  for (const part of sigHeader.split(',')) {
    const [k, v] = part.split('=', 2).map((s) => s.trim())
    if (k === 't') timestamp = v
    if (k === 'v1' && v) signatures.push(v)
  }
  if (!/^\d+$/.test(timestamp) || signatures.length === 0) throw new WebhookSignatureError('malformed signature header')
  if (Math.abs(nowSeconds - Number(timestamp)) > tolerance) throw new WebhookSignatureError('timestamp outside tolerance')
  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')
  if (!signatures.some((s) => safeEqual(s, expected))) throw new WebhookSignatureError('signature mismatch')
}

/** Builds the header a real Stripe webhook would carry — used by tests. */
export function stripeSignatureHeader(rawBody: string, secret: string, t = Math.floor(Date.now() / 1000)): string {
  const v1 = createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex')
  return `t=${t},v1=${v1}`
}

function form(params: Record<string, string | number | boolean | undefined>): string {
  const out = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined) out.append(k, String(v))
  return out.toString()
}

type StripeObject = Record<string, unknown> & { id?: string; metadata?: Record<string, string> }

export function createStripeProvider(opts: {
  secretKey: string
  webhookSecret: string
  automaticTax: boolean
  apiBase?: string
  fetch?: FetchLike
}): PaymentProvider {
  const doFetch: FetchLike = opts.fetch ?? (globalThis.fetch as unknown as FetchLike)
  const apiBase = opts.apiBase ?? 'https://api.stripe.com'

  return {
    id: 'stripe',

    async createCheckout(input: CreateCheckoutInput) {
      if (!opts.secretKey) throw new ProviderError('STRIPE_SECRET_KEY is not set')
      const params: Record<string, string | number | boolean | undefined> = {
        mode: 'payment',
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        customer_email: input.email,
        client_reference_id: input.orderId,
        'metadata[order_id]': input.orderId,
        'payment_intent_data[metadata][order_id]': input.orderId,
        'automatic_tax[enabled]': opts.automaticTax ? 'true' : undefined,
        // If Stripe Managed Payments requires an extra Checkout Session
        // parameter for your account, add it here (see docs/PAYMENTS.md).
      }
      input.lines.forEach((line, i) => {
        params[`line_items[${i}][quantity]`] = 1
        params[`line_items[${i}][price_data][currency]`] = line.currency.toLowerCase()
        params[`line_items[${i}][price_data][unit_amount]`] = line.priceCents
        params[`line_items[${i}][price_data][product_data][name]`] = line.name
        params[`line_items[${i}][price_data][product_data][description]`] = line.description
        // Stripe Tax code for downloadable software, personal use.
        params[`line_items[${i}][price_data][product_data][tax_code]`] = opts.automaticTax ? 'txcd_10202000' : undefined
        params[`line_items[${i}][price_data][product_data][metadata][product]`] = line.product
        params[`line_items[${i}][price_data][product_data][metadata][plan]`] = line.plan
      })

      const res = await doFetch(`${apiBase}/v1/checkout/sessions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${opts.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': `checkout-${input.orderId}`,
        },
        body: form(params),
      })
      const data = (await res.json()) as { id?: string; url?: string; error?: { message?: string } }
      if (!res.ok || !data.url || !data.id) throw new ProviderError(`Stripe: ${data.error?.message ?? `HTTP ${res.status}`}`)
      return { url: data.url, sessionId: data.id }
    },

    parseWebhook(rawBody: string, headers: Headers): PaymentEvent {
      verifyStripeSignature(rawBody, header(headers, 'stripe-signature'), opts.webhookSecret)
      const event = JSON.parse(rawBody) as { id: string; type: string; data: { object: StripeObject } }
      const obj = event.data?.object ?? {}

      switch (event.type) {
        case 'checkout.session.completed':
        case 'checkout.session.async_payment_succeeded': {
          if (obj.payment_status !== 'paid') return { kind: 'ignored', eventId: event.id, type: `${event.type}:unpaid` }
          const orderId = (obj.client_reference_id as string) || obj.metadata?.order_id
          if (!orderId) return { kind: 'ignored', eventId: event.id, type: `${event.type}:no-order` }
          return {
            kind: 'paid',
            eventId: event.id,
            orderId,
            paymentRef: String(obj.payment_intent ?? obj.id),
            subtotalCents: typeof obj.amount_subtotal === 'number' ? obj.amount_subtotal : undefined,
            currency: typeof obj.currency === 'string' ? obj.currency.toUpperCase() : undefined,
          }
        }
        case 'charge.refunded': {
          const full = obj.refunded === true || obj.amount_refunded === obj.amount
          return { kind: 'refunded', eventId: event.id, paymentRef: String(obj.payment_intent ?? ''), full }
        }
        case 'charge.dispute.created':
          return { kind: 'disputed', eventId: event.id, paymentRef: String(obj.payment_intent ?? '') }
        default:
          return { kind: 'ignored', eventId: event.id, type: event.type }
      }
    },
  }
}
