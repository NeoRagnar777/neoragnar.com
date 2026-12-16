/* The payment adapter contract. A provider does exactly two things:
   1. turn an order into a hosted-checkout URL, and
   2. turn a signed webhook into a provider-neutral PaymentEvent.
   Everything after that (order records, licenses, delivery, email) is shared. */

export type CheckoutLine = {
  product: string
  plan: string
  name: string
  description: string
  priceCents: number
  currency: string
}

export type CreateCheckoutInput = {
  orderId: string
  email: string
  currency: string
  lines: CheckoutLine[]
  successUrl: string
  cancelUrl: string
}

export type CreateCheckoutResult = {
  /** Where to send the buyer. */
  url: string
  /** Provider's id for the checkout (Stripe session id, Paddle transaction id…). */
  sessionId: string
}

export type PaymentEvent =
  | {
      kind: 'paid'
      eventId: string
      orderId: string
      /** Provider payment reference used to match later refunds/disputes. */
      paymentRef: string
      /** Pre-tax amount actually charged, when the provider reports it. */
      subtotalCents?: number
      currency?: string
    }
  | { kind: 'refunded'; eventId: string; paymentRef?: string; orderId?: string; full: boolean }
  | { kind: 'disputed'; eventId: string; paymentRef?: string; orderId?: string }
  | { kind: 'ignored'; eventId: string; type: string }

export type Headers = Record<string, string | string[] | undefined>

export interface PaymentProvider {
  readonly id: 'mock' | 'stripe' | 'paddle'
  createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult>
  /** Verifies the signature (throws WebhookSignatureError) and normalises the event. */
  parseWebhook(rawBody: string, headers: Headers): PaymentEvent
}

export class WebhookSignatureError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WebhookSignatureError'
  }
}

export class ProviderError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ProviderError'
  }
}

export function header(headers: Headers, name: string): string | undefined {
  const v = headers[name.toLowerCase()]
  return Array.isArray(v) ? v[0] : v
}

/** fetch is injectable so tests never touch the network. */
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => Promise<{
  ok: boolean
  status: number
  json(): Promise<unknown>
  text(): Promise<string>
}>
