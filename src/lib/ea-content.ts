import { CONTACT } from './content'

/* ===========================================================================
   NEO EA — MT5 Expert Advisor product page content.
   Everything sellable lives here: copy, plans, prices, checkout links, FAQ.
   =========================================================================== */

export const EA = {
  name: 'NEO EA',
  slug: 'neo-ea',
  version: 'v7.7',
  platform: 'MetaTrader 5',
  format: '.ex5 (compiled MQL5)',
  path: '/ea',
  eyebrow: 'EXPERT ADVISOR // METATRADER 5',
  tagline: 'It trades the plan. Never the mood.',
  description:
    'NEO EA is a compiled MQL5 expert advisor for MetaTrader 5 — a rules-based execution engine with a hard-coded risk layer. Attach it to one chart, load your set file, and let it run the shift you would rather skip. Signed 777, license-locked, updated for as long as you hold a key.',
  primaryCta: { label: 'Get a license', href: '#pricing' },
  secondaryCta: { label: 'How it works', href: '#how-it-works' },
}

export const EA_NAV_LINKS = [
  { label: 'Signal', href: '#ea-hero' },
  { label: 'Engine', href: '#features' },
  { label: 'Deploy', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
]

/** Compact spec strip under the hero. */
export const EA_SPECS = [
  { value: 'MT5', label: 'Platform', sub: 'MetaTrader 5 · build 4000+' },
  { value: '.ex5', label: 'Delivery', sub: 'compiled MQL5 + set files' },
  { value: '1 chart', label: 'Footprint', sub: 'attach once, runs everything' },
  { value: '777', label: 'Signature', sub: 'license-locked to your account' },
]

/* ===========================================================================
   ENGINE — feature bento
   =========================================================================== */
export type EAFeature = {
  id: string
  icon: string
  title: string
  blurb: string
  tags: string[]
  span?: string
  accent: 'signal' | 'forge' | 'violet' | 'ember' | 'gold'
}

export const EA_FEATURES: EAFeature[] = [
  {
    id: 'risk',
    icon: 'ShieldCheck',
    title: 'Risk engine first',
    blurb:
      'Fixed-fractional position sizing, a hard equity stop and a daily loss cutoff that flat-out refuses to trade past your limit. The strategy sits on top of the risk layer — never the other way around.',
    tags: ['% risk per trade', 'daily cutoff', 'equity stop'],
    span: 'md:col-span-7',
    accent: 'signal',
  },
  {
    id: 'prop',
    icon: 'Target',
    title: 'Prop-firm mode',
    blurb:
      'Drawdown-aware presets tuned for evaluation rules — max daily loss, max total loss, and news-window blackouts.',
    tags: ['challenge presets', 'news filter'],
    span: 'md:col-span-5',
    accent: 'gold',
  },
  {
    id: 'sessions',
    icon: 'Clock',
    title: 'Session & news control',
    blurb:
      'Trade only the windows you choose. Time-of-day filters, day-of-week switches and a high-impact news blackout keep it out of the chop.',
    tags: ['session windows', 'news blackout'],
    span: 'md:col-span-5',
    accent: 'violet',
  },
  {
    id: 'broker',
    icon: 'Network',
    title: 'Broker agnostic',
    blurb:
      'Runs on any MT5 broker, hedging or netting, any leverage. Auto-detects symbol specs — digits, tick value, stop levels.',
    tags: ['hedging + netting', 'auto symbol specs'],
    span: 'md:col-span-4',
    accent: 'forge',
  },
  {
    id: 'journal',
    icon: 'ScrollText',
    title: 'Transparent journal',
    blurb:
      'Every decision is logged — entries, skips, and why. No black box: you can audit each trade against the rules.',
    tags: ['full logs', 'audit trail'],
    span: 'md:col-span-4',
    accent: 'ember',
  },
  {
    id: 'license',
    icon: 'KeyRound',
    title: 'License-locked builds',
    blurb:
      'Your key binds the build to your MT5 account number. Switch accounts anytime — re-issue is one email away.',
    tags: ['account-bound key', 'free re-issue'],
    span: 'md:col-span-4',
    accent: 'signal',
  },
]

/* ===========================================================================
   DEPLOY — three steps from checkout to live chart
   =========================================================================== */
export const EA_STEPS = [
  {
    n: '01',
    title: 'Pick your license',
    body: 'One-time lifetime key, or a subscription that runs while you do. Checkout takes a minute.',
  },
  {
    n: '02',
    title: 'Receive the build',
    body: 'The .ex5, set files and your license key land in your inbox — bound to the MT5 account number you give at checkout.',
  },
  {
    n: '03',
    title: 'Attach & run',
    body: 'Drop NEO EA on one chart, load the set file, enable algo trading. It handles the rest — and logs everything.',
  },
]

/* ===========================================================================
   PRICING
   Wire the checkout constants to Stripe Payment Links (or any checkout URL).
   While a link is empty, the buy button falls back to a pre-filled email.
   =========================================================================== */
export const EA_CHECKOUT = {
  /** Stripe Payment Link — one-time payment (lifetime license) */
  lifetime: '',
  /** Stripe Payment Link — recurring monthly subscription */
  subscriptionMonthly: '',
  /** Stripe Payment Link — recurring yearly subscription */
  subscriptionYearly: '',
}

export type EAPlan = {
  id: 'subscription' | 'lifetime'
  name: string
  kicker: string
  /** price per billing period, keyed by toggle state (lifetime ignores it) */
  price: { monthly: string; yearly: string }
  period: { monthly: string; yearly: string }
  note: { monthly: string; yearly: string }
  features: string[]
  cta: string
  highlight?: boolean
}

export const EA_PLANS: EAPlan[] = [
  {
    id: 'subscription',
    name: 'Subscription',
    kicker: 'RUNS WHILE YOU DO',
    price: { monthly: '$39', yearly: '$349' },
    period: { monthly: '/ month', yearly: '/ year' },
    note: { monthly: 'cancel anytime', yearly: '≈ $29/mo — 2 months free' },
    features: [
      'License key for 1 live MT5 account',
      'Unlimited demo accounts',
      'All updates while subscribed',
      'Set files for every release',
      'Account switch — free re-issue',
      'Email support',
    ],
    cta: 'Start subscription',
  },
  {
    id: 'lifetime',
    name: 'Lifetime license',
    kicker: 'ONE PAYMENT. YOURS.',
    price: { monthly: '$499', yearly: '$499' },
    period: { monthly: 'one-time', yearly: 'one-time' },
    note: { monthly: 'no renewals, ever', yearly: 'no renewals, ever' },
    features: [
      'License keys for 2 live MT5 accounts',
      'Unlimited demo accounts',
      'Lifetime updates — every future build',
      'Set files for every release',
      'Account switch — free re-issue',
      'Priority email support',
    ],
    cta: 'Buy lifetime',
    highlight: true,
  },
]

/** Returns the checkout URL for a plan, or a pre-filled mailto fallback. */
export function checkoutHref(plan: EAPlan, billing: 'monthly' | 'yearly'): string {
  const url =
    plan.id === 'lifetime'
      ? EA_CHECKOUT.lifetime
      : billing === 'yearly'
        ? EA_CHECKOUT.subscriptionYearly
        : EA_CHECKOUT.subscriptionMonthly
  if (url) return url
  const subject = `NEO EA — ${plan.id === 'lifetime' ? 'lifetime license' : `${billing} subscription`}`
  const body = 'MT5 account number:\nBroker:\n\n(reply with payment details)'
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/* ===========================================================================
   FAQ
   =========================================================================== */
export const EA_FAQ = [
  {
    q: 'What exactly do I get?',
    a: 'A compiled .ex5 build of NEO EA for MetaTrader 5, the recommended set files, an install guide, and a license key bound to your MT5 account number. Subscriptions stay active while billing runs; the lifetime key never expires.',
  },
  {
    q: 'How does the license work?',
    a: 'The key locks the EA to your MT5 account number — it runs on any machine or VPS with that account. Changing accounts or brokers? Email from your purchase address and a re-issued key goes out, free.',
  },
  {
    q: 'Which brokers and account types are supported?',
    a: 'Any MetaTrader 5 broker — hedging or netting, any leverage. The EA auto-detects symbol specifications, so no manual calibration is needed.',
  },
  {
    q: 'Can I use it on a prop-firm / funded account?',
    a: 'Yes — prop-firm mode ships with drawdown-aware presets for evaluation rules. Always confirm your specific firm allows expert advisors before running one.',
  },
  {
    q: 'Do I get updates?',
    a: 'Every release ships to all active licenses: lifetime keys get every future build forever, subscriptions get every build while active.',
  },
  {
    q: 'What is the refund policy?',
    a: 'Digital delivery means all sales are final once the build and key are sent. Not sure yet? Ask for a demo-account build first and test it on your broker before paying.',
  },
  {
    q: 'Does the EA guarantee profits?',
    a: 'No — and nobody honest will tell you otherwise. NEO EA executes a rules-based strategy with strict risk control, but trading leveraged products carries real risk of loss. Test on demo, size responsibly.',
  },
]

/* ===========================================================================
   RISK DISCLAIMER — shown in the page footer
   =========================================================================== */
export const EA_DISCLAIMER =
  'Trading foreign exchange, CFDs and other leveraged products carries a high level of risk and may not be suitable for all investors. Past performance — live, demo or backtested — is not indicative of future results. NEO EA is a software tool, not financial advice; you are solely responsible for your trading decisions and settings. Never trade with money you cannot afford to lose.'
