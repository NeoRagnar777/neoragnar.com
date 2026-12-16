# Product file schema

One Markdown file per product in `src/content/products/<slug>.md`: YAML front matter
for the structured data, Markdown body for “What it does, in plain words”.
The schema is enforced at build time by `src/content.config.ts` (website) and read by
`server/src/catalog.ts` (store API: prices and license rules). A copy-ready example with
every field is `src/content/products/_template.md`.

## Identity and listing

| Field | Type | Required | Notes |
|---|---|---|---|
| `name` | text | yes | Display name. |
| `status` | `draft` \| `coming-soon` \| `available` \| `retired` | yes | `draft` never appears in production builds and can never be bought in production. `coming-soon` shows a hazard stripe, a placeholder notice and a Notify-me form. Only `available` products with a priced plan can be bought. |
| `type` | `trade-manager` \| `account-protector` \| `visual-tool` \| `utility` \| `automated-ea` | yes | Drives the catalog “Type” filter. `automated-ea` is kept for the future; the filter group only appears when a product uses it. |
| `tagline` | text | yes | Second (grey) line of the headline. |
| `summary` | text ≤ 220 | yes | Cards, meta description fallback, OG image. |
| `featured` | boolean | no | Show on the home page (first three by `order`). |
| `order` | number | no | Sort key, default 100. |
| `visual` | `protector` \| `trailing` \| `breakeven` \| `partials` \| `hud` | no | Generated diagram used when there is no `cover`. |
| `cover`, `coverAlt` | image path, text | no | Relative to the file, e.g. `./slug/cover.png`. |
| `gallery[]` | `{ src, alt, caption? }` | no | Screenshots. Scrub account details first. |
| `version`, `releaseDate` | text, date | no | Current release. |
| `symbols` | list | no | `[Any]` for symbol-agnostic tools. Drives the “Symbol” filter. Empty = “To be announced”. |
| `timeframes` | list | no | |

## Behaviour (what the page is about)

| Field | Type | Notes |
|---|---|---|
| `highlights[]` | text | Short factual bullets under the overview. |
| `behaviour[]` | `{ when, then }` | Rendered as the “When → It” table. State exactly what happens to the position. |
| `neverDoes[]` | text | Rendered with red crosses. |
| `audience.for[]`, `audience.notFor[]` | text | “Who it’s for / not a fit”. |

## Requirements, settings, installation

| Field | Type | Notes |
|---|---|---|
| `requirements.platform` | text | Default: MT5 desktop terminal. |
| `requirements.accountTypes` | `[hedging, netting]` subset | Empty = “Confirmed at release”. |
| `requirements.brokers`, `minBalance` | text | Defaults shown if omitted. |
| `requirements.vps` | `required` \| `recommended` \| `optional` \| `not-needed` | plus `vpsNote`. |
| `requirements.other[]` | text | |
| `inputs[]` | `{ group?, name, default, description }` | The settings table. `default` is text (quote numbers). |
| `installation[]` | text | Empty = the standard six steps. |

## Releases and support

| Field | Type | Notes |
|---|---|---|
| `changelog[]` | `{ version, date, notes[] }` | Shown newest first. The store API also uses `version` + `date` to apply each plan’s update window to downloads. |
| `faq[]` | `{ q, a }` | Three standard questions are appended automatically. |

## Pricing and license

| Field | Type | Notes |
|---|---|---|
| `pricing.currency` | ISO code | Default `USD`. All products in one order must share a currency. |
| `pricing.note` | text | Shown under the plans. |
| `pricing.plans[].id` | `a-z0-9-` | Stored on every license. **Never change after the first sale.** |
| `…name` | text | |
| `…price` | number > 0 | One-time price. Omit → “Price at launch” and the plan can’t be bought. |
| `…termDays` | integer | License length. Omit = lifetime. No auto-renewal: renewing = buying again. |
| `…liveAccounts` | integer ≥ 1 | Live MT5 accounts bound at the same time. |
| `…demoAccounts` | integer or `unlimited` | Default `unlimited`. |
| `…accountChangesPerYear` | integer | Self-service releases per rolling 365 days. Default 3. |
| `…updatesDays` | integer | Days of updates from purchase. Omit = while the license is valid. |
| `…includes[]` | text | Checklist on the plan card. |
| `…highlight` | boolean | Pre-selected plan. |
| `licenseNotes[]` | text | Product-specific additions to the license terms. |

## Verified results — renders nothing when empty

| Field | Type | Notes |
|---|---|---|
| `results[].title` | text | |
| `…kind` | `backtest-report` \| `forward-test` \| `live-statement` \| `third-party-verified` | |
| `…file` **or** `…url` | `/results/...` path or https URL | At least one is required. Files go in `public/results/<slug>/`. |
| `…period` | text | Required. |
| `…symbol`, `broker`, `accountType`, `modelling`, `notes` | text | Test conditions. |

## SEO

| Field | Notes |
|---|---|
| `seo.title` | Defaults to “Name — Type for MT5”. |
| `seo.description` | ≤ 170 characters. Defaults to `summary`. |

Structured data is generated automatically: `SoftwareApplication` with `Offer`s only
when the product is purchasable (no ratings or reviews are ever emitted), plus a
`BreadcrumbList`.
