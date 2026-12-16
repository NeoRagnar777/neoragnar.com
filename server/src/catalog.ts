/* Reads prices and license rules straight from the product files in
   src/content/products — the same files the website is built from — so the
   server never trusts a price sent by a browser. */

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

export type CatalogPlan = {
  id: string
  name: string
  /** Price in minor units (cents). */
  priceCents: number
  currency: string
  /** null = lifetime license. */
  termDays: number | null
  liveAccounts: number
  /** -1 = unlimited */
  demoAccounts: number
  accountChangesPerYear: number
  /** null = updates for as long as the license is valid. */
  updatesDays: number | null
}

export type CatalogProduct = {
  slug: string
  name: string
  status: 'draft' | 'coming-soon' | 'available' | 'retired'
  version: string | null
  /** From the product file's changelog: used to decide which builds a license may download. */
  releases: { version: string; date: string }[]
  plans: CatalogPlan[]
}

export type Catalog = {
  get(slug: string): CatalogProduct | undefined
  all(): CatalogProduct[]
}

type RawPlan = {
  id?: unknown
  name?: unknown
  price?: unknown
  termDays?: unknown
  liveAccounts?: unknown
  demoAccounts?: unknown
  accountChangesPerYear?: unknown
  updatesDays?: unknown
}

function frontmatter(source: string): Record<string, unknown> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)
  if (!m) return {}
  const data = parse(m[1])
  return data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
}

function toPlan(raw: RawPlan, currency: string, where: string): CatalogPlan | null {
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') throw new Error(`${where}: plan without id/name`)
  // A plan without a price cannot be bought yet — skip it rather than fail.
  if (typeof raw.price !== 'number') return null
  const demo = raw.demoAccounts === undefined || raw.demoAccounts === 'unlimited' ? -1 : Number(raw.demoAccounts)
  return {
    id: raw.id,
    name: raw.name,
    priceCents: Math.round(raw.price * 100),
    currency: currency.toUpperCase(),
    termDays: typeof raw.termDays === 'number' ? raw.termDays : null,
    liveAccounts: Number(raw.liveAccounts ?? 1),
    demoAccounts: Number.isFinite(demo) ? demo : -1,
    accountChangesPerYear: typeof raw.accountChangesPerYear === 'number' ? raw.accountChangesPerYear : 3,
    updatesDays: typeof raw.updatesDays === 'number' ? raw.updatesDays : null,
  }
}

export function parseProduct(slug: string, source: string): CatalogProduct {
  const data = frontmatter(source)
  const where = `product "${slug}"`
  const pricing = (data.pricing ?? {}) as { currency?: unknown; plans?: unknown }
  const currency = typeof pricing.currency === 'string' ? pricing.currency : 'USD'
  const rawPlans = Array.isArray(pricing.plans) ? (pricing.plans as RawPlan[]) : []
  return {
    slug,
    name: String(data.name ?? slug),
    status: (data.status as CatalogProduct['status']) ?? 'draft',
    version: typeof data.version === 'string' ? data.version : null,
    releases: (Array.isArray(data.changelog) ? (data.changelog as { version?: unknown; date?: unknown }[]) : [])
      .filter((c) => c.version !== undefined && c.date !== undefined)
      .map((c) => ({
        version: String(c.version),
        date: c.date instanceof Date ? c.date.toISOString().slice(0, 10) : String(c.date),
      })),
    plans: rawPlans.map((p) => toPlan(p, currency, where)).filter((p): p is CatalogPlan => p !== null),
  }
}

export function loadCatalog(dir: string, opts: { includeDrafts: boolean }): Catalog {
  const products = new Map<string, CatalogProduct>()
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md') || file.startsWith('_')) continue
    const slug = file.replace(/\.md$/, '')
    const product = parseProduct(slug, readFileSync(join(dir, file), 'utf8'))
    if (product.status === 'draft' && !opts.includeDrafts) continue
    products.set(slug, product)
  }
  return { get: (slug) => products.get(slug), all: () => [...products.values()] }
}

export function catalogFrom(list: CatalogProduct[]): Catalog {
  const map = new Map(list.map((p) => [p.slug, p]))
  return { get: (s) => map.get(s), all: () => [...map.values()] }
}

/** A product can be sold only when it is "available" and the plan has a price. */
export function findSellable(catalog: Catalog, slug: string, planId: string): { product: CatalogProduct; plan: CatalogPlan } | null {
  const product = catalog.get(slug)
  if (!product) return null
  if (product.status !== 'available' && product.status !== 'draft') return null
  const plan = product.plans.find((p) => p.id === planId)
  return plan ? { product, plan } : null
}
