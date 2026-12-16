/* Local test provider: no account, no network, no money.
   createCheckout points at the site's /checkout/test/ page. That page calls
   POST /api/mock/complete, which builds a signed mock webhook and feeds it
   through the SAME webhook path as a real provider — so the whole
   order → payment → license → delivery chain runs end to end locally.
   The server refuses to start with this provider in production. */

import { createHmac } from 'node:crypto'
import { randomId, safeEqual } from '../crypto.ts'
import { header, WebhookSignatureError, type CreateCheckoutInput, type Headers, type PaymentEvent, type PaymentProvider } from './types.ts'

export type MockEvent = {
  id: string
  type: 'payment.succeeded' | 'payment.refunded' | 'payment.disputed'
  order_id: string
  payment_ref: string
  subtotal_cents?: number
  currency?: string
}

export function mockSignature(rawBody: string, secret: string): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex')
}

export function createMockProvider(opts: { webhookSecret: string; siteUrl: string }): PaymentProvider {
  return {
    id: 'mock',

    async createCheckout(input: CreateCheckoutInput) {
      const sessionId = randomId('mock_cs')
      const url = `${opts.siteUrl}/checkout/test/?session=${encodeURIComponent(sessionId)}&order=${encodeURIComponent(input.orderId)}`
      return { url, sessionId }
    },

    parseWebhook(rawBody: string, headers: Headers): PaymentEvent {
      const sig = header(headers, 'x-mock-signature')
      if (!sig || !safeEqual(sig, mockSignature(rawBody, opts.webhookSecret)))
        throw new WebhookSignatureError('mock signature mismatch')
      const e = JSON.parse(rawBody) as MockEvent
      if (e.type === 'payment.succeeded')
        return {
          kind: 'paid',
          eventId: e.id,
          orderId: e.order_id,
          paymentRef: e.payment_ref,
          subtotalCents: e.subtotal_cents,
          currency: e.currency,
        }
      if (e.type === 'payment.refunded') return { kind: 'refunded', eventId: e.id, paymentRef: e.payment_ref, full: true }
      if (e.type === 'payment.disputed') return { kind: 'disputed', eventId: e.id, paymentRef: e.payment_ref }
      return { kind: 'ignored', eventId: e.id, type: String(e.type) }
    },
  }
}
