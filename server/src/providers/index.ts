import type { Config } from '../config.ts'
import { createMockProvider } from './mock.ts'
import { createPaddleProvider } from './paddle.ts'
import { createStripeProvider } from './stripe.ts'
import type { PaymentProvider } from './types.ts'

export type { PaymentProvider } from './types.ts'

/** The single switch between providers: PAYMENT_PROVIDER=mock|stripe|paddle. */
export function createProvider(cfg: Config): PaymentProvider {
  switch (cfg.provider) {
    case 'stripe':
      return createStripeProvider(cfg.stripe)
    case 'paddle':
      return createPaddleProvider(cfg.paddle)
    case 'mock':
      return createMockProvider({ webhookSecret: cfg.mock.webhookSecret, siteUrl: cfg.siteUrl })
    default:
      throw new Error(`Unknown PAYMENT_PROVIDER "${String(cfg.provider)}"`)
  }
}
