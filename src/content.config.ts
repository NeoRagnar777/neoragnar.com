import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/* ===========================================================================
   CONTENT SCHEMAS
   The build fails with a readable error if a content file does not match
   these schemas. Field-by-field documentation: docs/PRODUCT-SCHEMA.md.
   Files whose name starts with "_" are ignored (templates, notes).
   =========================================================================== */

const text = z.string().trim().min(1)

/** 'automated-ea' is kept in the model for the future; no product uses it today. */
const productTypes = ['trade-manager', 'account-protector', 'visual-tool', 'utility', 'automated-ea'] as const
const visuals = ['protector', 'trailing', 'breakeven', 'partials', 'hud'] as const
const statuses = ['draft', 'coming-soon', 'available', 'retired'] as const

const plan = z.object({
  /** Stable id, e.g. "single", "triple". Used by the cart and the license server. */
  id: z.string().regex(/^[a-z0-9-]+$/, 'plan id: lowercase letters, digits and dashes only'),
  name: text,
  /** One-time price in the product's currency. Omit while the price is not set — the plan then cannot be bought. */
  price: z.number().positive().optional(),
  /** License length in days. Omit for a lifetime license. */
  termDays: z.number().int().positive().optional(),
  /** Live (real-money) MT5 accounts the license can be bound to at the same time. */
  liveAccounts: z.number().int().positive(),
  /** Demo accounts: a number, or "unlimited". */
  demoAccounts: z.union([z.number().int().nonnegative(), z.literal('unlimited')]).default('unlimited'),
  /** How many times per 365 days the buyer may swap a bound account themselves. */
  accountChangesPerYear: z.number().int().nonnegative().default(3),
  /** Days of free updates from purchase. Omit = updates for as long as the license is valid. */
  updatesDays: z.number().int().positive().optional(),
  includes: z.array(text).default([]),
  highlight: z.boolean().default(false),
})

const result = z.object({
  title: text,
  kind: z.enum(['backtest-report', 'forward-test', 'live-statement', 'third-party-verified']),
  /** Path under /public, e.g. /results/protector/2027-backtest.html — or use `url`. */
  file: z.string().startsWith('/').optional(),
  /** External verified page (e.g. a Myfxbook / FX Blue verified track record). */
  url: z.url().optional(),
  period: text,
  symbol: z.string().optional(),
  broker: z.string().optional(),
  accountType: z.string().optional(),
  /** Modelling mode for tester reports, e.g. "Every tick based on real ticks". */
  modelling: z.string().optional(),
  notes: z.string().optional(),
}).refine((r) => r.file || r.url, { message: 'each result needs either `file` or `url`' })

const products = defineCollection({
  loader: glob({ pattern: ['*.md', '!_*.md'], base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      name: text,
      status: z.enum(statuses),
      type: z.enum(productTypes),
      tagline: text,
      /** 1–2 sentences: catalog cards and the meta description. */
      summary: text.max(220),
      featured: z.boolean().default(false),
      /** Generated illustration used when no cover image is supplied. */
      visual: z.enum(visuals).default('hud'),
      /** Lower numbers appear first. */
      order: z.number().default(100),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      gallery: z.array(z.object({ src: image(), alt: text, caption: z.string().optional() })).default([]),
      /** Current released version, e.g. "1.2.0". Omit until released. */
      version: z.string().optional(),
      releaseDate: z.coerce.date().optional(),
      /** "Any" for symbol-agnostic tools; otherwise e.g. ["XAUUSD", "EURUSD"]. */
      symbols: z.array(text).default([]),
      timeframes: z.array(text).default([]),
      highlights: z.array(text).default([]),
      /** Precisely what the tool does to a position: "when …" → "it …". The core of every product page. */
      behaviour: z.array(z.object({ when: text, then: text })).default([]),
      /** Things the tool never does, stated explicitly (e.g. "never opens a trade"). */
      neverDoes: z.array(text).default([]),
      audience: z.object({ for: z.array(text).default([]), notFor: z.array(text).default([]) }).default({ for: [], notFor: [] }),
      requirements: z
        .object({
          platform: text.default('MetaTrader 5 (desktop terminal, Windows or a Windows VPS)'),
          accountTypes: z.array(z.enum(['hedging', 'netting'])).default([]),
          brokers: z.string().optional(),
          minBalance: z.string().optional(),
          vps: z.enum(['required', 'recommended', 'optional', 'not-needed']).optional(),
          vpsNote: z.string().optional(),
          other: z.array(text).default([]),
        })
        .default({ platform: 'MetaTrader 5 (desktop terminal, Windows or a Windows VPS)', accountTypes: [], other: [] }),
      inputs: z
        .array(z.object({ group: z.string().optional(), name: text, default: z.string(), description: text }))
        .default([]),
      installation: z.array(text).default([]),
      changelog: z
        .array(z.object({ version: text, date: z.coerce.date(), notes: z.array(text).min(1) }))
        .default([]),
      faq: z.array(z.object({ q: text, a: text })).default([]),
      pricing: z
        .object({
          currency: z.string().length(3).default('USD'),
          plans: z.array(plan).default([]),
          /** Shown under the plans, e.g. "Prices exclude VAT where applicable." */
          note: z.string().optional(),
        })
        .default({ currency: 'USD', plans: [] }),
      /** Product-specific license notes added to the standard license terms. */
      licenseNotes: z.array(text).default([]),
      /** Verified results: the section renders ONLY when this list has entries. */
      results: z.array(result).default([]),
      seo: z.object({ title: z.string().optional(), description: z.string().max(170).optional() }).default({}),
    }),
})

const learn = defineCollection({
  loader: glob({ pattern: ['*.md', '!_*.md'], base: './src/content/learn' }),
  schema: z.object({
    title: text,
    description: text.max(170),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    order: z.number().default(100),
    tags: z.array(z.string()).default([]),
  }),
})

const news = defineCollection({
  loader: glob({ pattern: ['*.md', '!_*.md'], base: './src/content/news' }),
  schema: z.object({
    title: text,
    date: z.coerce.date(),
    kind: z.enum(['release', 'update', 'site', 'announcement']),
    /** Product slug this entry is about, if any. */
    product: z.string().optional(),
  }),
})

const legal = defineCollection({
  loader: glob({ pattern: ['*.md', '!_*.md'], base: './src/content/legal' }),
  schema: z.object({
    title: text,
    description: text.max(170),
    updated: z.coerce.date(),
    /** Drafts show a prominent "not yet reviewed" banner. Set to false after review. */
    draft: z.boolean().default(true),
    order: z.number().default(100),
  }),
})

export const collections = { products, learn, news, legal }
