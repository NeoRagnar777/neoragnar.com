import { getCollection, type CollectionEntry } from 'astro:content'

export type Product = CollectionEntry<'products'>
export type ProductType = Product['data']['type']
export type ProductStatus = Product['data']['status']
export type Plan = Product['data']['pricing']['plans'][number]

export const TYPE_LABELS: Record<ProductType, string> = {
  'trade-manager': 'Trade manager',
  'account-protector': 'Account protector',
  'visual-tool': 'On-chart visual tool',
  utility: 'Utility',
  'automated-ea': 'Automated EA',
}

/** Catalog filter groups. A group only appears when at least one product is in it. */
export const TYPE_FILTER_GROUPS: { id: string; label: string; types: ProductType[] }[] = [
  { id: 'trade-manager', label: 'Trade managers', types: ['trade-manager'] },
  { id: 'account-protector', label: 'Account protectors', types: ['account-protector'] },
  { id: 'visual-tool', label: 'Visual tools & utilities', types: ['visual-tool', 'utility'] },
  { id: 'automated-ea', label: 'Automated EAs', types: ['automated-ea'] },
]

export const STATUS_LABELS: Record<ProductStatus, string> = {
  draft: 'Draft',
  'coming-soon': 'Coming soon',
  available: 'Available',
  retired: 'Retired',
}

/** Drafts appear only in `astro dev` or a local test build (`npm run build:test`), never in a production build. */
export const INCLUDE_DRAFTS = import.meta.env.DEV || import.meta.env.PUBLIC_INCLUDE_DRAFTS === 'true'

export async function getProducts(): Promise<Product[]> {
  const all = await getCollection('products', (p) => INCLUDE_DRAFTS || p.data.status !== 'draft')
  return all.sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name))
}

export function isPurchasable(p: Product): boolean {
  const sellable = p.data.status === 'available' || (INCLUDE_DRAFTS && p.data.status === 'draft')
  return sellable && p.data.pricing.plans.some((pl) => pl.price !== undefined)
}

export function formatPrice(amount: number | undefined, currency: string): string | null {
  if (amount === undefined) return null
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)
}

export function termLabel(plan: Plan): string {
  if (!plan.termDays) return 'Lifetime license'
  if (plan.termDays % 365 === 0) return `${plan.termDays / 365}-year license`
  return `${plan.termDays}-day license`
}

export function accountsLabel(plan: Plan): string {
  const live = `${plan.liveAccounts} live account${plan.liveAccounts === 1 ? '' : 's'}`
  const demo = plan.demoAccounts === 'unlimited' ? 'unlimited demo' : `${plan.demoAccounts} demo`
  return `${live} · ${demo}`
}

/** Lowest set price across plans, or undefined when no price is published. */
export function fromPrice(p: Product): number | undefined {
  const prices = p.data.pricing.plans.map((pl) => pl.price).filter((x): x is number => x !== undefined)
  return prices.length ? Math.min(...prices) : undefined
}

export function symbolLabel(symbols: string[]): string {
  if (symbols.length === 0) return 'To be announced'
  if (symbols.some((s) => s.toLowerCase() === 'any')) return 'Any symbol'
  return symbols.join(', ')
}

export function productUrl(p: Product | string): string {
  return `/products/${typeof p === 'string' ? p : p.id}/`
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}
