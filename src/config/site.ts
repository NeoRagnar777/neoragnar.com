/* ===========================================================================
   SITE SWITCHBOARD
   Every setting the owner may need to change lives here. Nothing in this file
   is secret: form IDs, store slugs and site keys are public by design. Never
   put an API *secret* key, webhook secret or password in this repository.
   =========================================================================== */

export const SITE = {
  name: 'Neo Ragnar',
  /** Short mark used in the logo and OG images. */
  mark: 'NR',
  url: 'https://neoragnar.com',
  tagline: 'Trade-management tools for MetaTrader 5.',
  description:
    'Neo Ragnar builds MetaTrader 5 tools that manage, protect and visualise the trades you open yourself — trailing stops, break-even, partial closes and account protection. They never open a trade.',
  /** Default social preview image (generated at build time). */
  ogDefault: '/og/default.png',
  locale: 'en',
} as const

/* ---------------------------------------------------------------------------
   STORE (public, build-time switches — set them in .env, see .env.example)
   The payment provider, prices, license rules and all secrets live on the
   store API (server/). The website only needs to know whether checkout is
   open and, for Paddle, the public client-side token.
   --------------------------------------------------------------------------- */
const env = import.meta.env

export const STORE = {
  /** false → product pages show "Checkout opens at launch" instead of Add to cart. */
  checkoutEnabled: env.PUBLIC_CHECKOUT_ENABLED === 'true',
  /** Base path of the store API. nginx proxies it to the Node service. */
  apiBase: (env.PUBLIC_API_BASE as string | undefined) || '/api',
  /** Paddle only: public client-side token for Paddle.js on /checkout/pay/. */
  paddleClientToken: (env.PUBLIC_PADDLE_CLIENT_TOKEN as string | undefined) || '',
  paddleSandbox: env.PUBLIC_PADDLE_SANDBOX !== 'false',
  /** Optional Cloudflare Turnstile site key (public) for the contact and notify forms. */
  turnstileSiteKey: (env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined) || '',
}

/* ---------------------------------------------------------------------------
   ANALYTICS — OFF by default.
   Only cookieless, privacy-friendly providers are supported, so no consent
   banner is required when one is switched on. Update the privacy and cookie
   pages if you enable one.
   --------------------------------------------------------------------------- */
export type AnalyticsProvider = 'none' | 'plausible' | 'umami' | 'cloudflare'

export const ANALYTICS: {
  provider: AnalyticsProvider
  /** plausible: script URL (default https://plausible.io/js/script.js) */
  scriptUrl: string
  /** plausible: domain · umami: website ID · cloudflare: beacon token */
  siteId: string
} = {
  provider: 'none',
  scriptUrl: '',
  siteId: '',
}

/* ---------------------------------------------------------------------------
   NAVIGATION
   --------------------------------------------------------------------------- */
export const NAV = [
  { label: 'Products', href: '/products/' },
  { label: 'Learn', href: '/learn/' },
  { label: 'About', href: '/about/' },
  { label: 'Support', href: '/support/' },
] as const

export const FOOTER_NAV = [
  {
    title: 'Store',
    links: [
      { label: 'All products', href: '/products/' },
      { label: 'My purchases', href: '/purchases/' },
      { label: 'License terms', href: '/legal/license-terms/' },
      { label: 'News & changelog', href: '/news/' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'All guides', href: '/learn/' },
      { label: 'Install an EA', href: '/learn/install-an-expert-advisor-in-mt5/' },
      { label: 'Trailing stops', href: '/learn/how-trailing-stops-work/' },
      { label: 'Drawdown rules', href: '/learn/protect-your-account-from-drawdown-rules/' },
    ],
  },
  {
    title: 'Brand',
    links: [
      { label: 'About', href: '/about/' },
      { label: 'Support', href: '/support/' },
    ],
  },
  {
    title: 'Legal (drafts)',
    links: [
      { label: 'Risk disclaimer', href: '/legal/risk-disclaimer/' },
      { label: 'Terms of sale', href: '/legal/terms-of-sale/' },
      { label: 'Refund policy', href: '/legal/refund-policy/' },
      { label: 'Privacy policy', href: '/legal/privacy/' },
      { label: 'Cookies', href: '/legal/cookies/' },
    ],
  },
] as const
