# neoragnar.com

Store and documentation site for **Neo Ragnar** — MetaTrader 5 trade-management tools
(protectors, trailing / break-even / partial-close managers, on-chart HUDs) that manage
trades the user opens and never open trades themselves.

| | |
|---|---|
| Site | Astro 7 (static output) · React 19 islands · Tailwind CSS v4 · TypeScript |
| Store API | Node 22.18+/24 · `node:http` · `node:sqlite` · Ed25519 signed licenses |
| Hosting | Static `dist/` on nginx (unchanged) + the store API behind `/api/` on the same server |

## Run it

```bash
npm install
npm run dev          # site only, http://localhost:4321
npm test             # store API tests (orders, licenses, delivery, webhook signatures)
npm run build        # type-check content + build dist/ + check every internal link
```

Whole purchase flow locally, with a fake payment provider and no accounts:

```bash
npm run build:test   # checkout enabled, draft test product included
npm run server       # store API on :8787 (mock provider, emails written to server/data/outbox/)
npm run preview:full # site + /api proxy on :4321 → open /products/zz-test-tool/
```

## Where things are

```
src/content/products/   one file per product  ← start here (HOW-TO-ADD-A-PRODUCT.md)
src/content/learn/      guides (Markdown)
src/content/legal/      legal drafts (Markdown, marked draft until reviewed)
src/content/news/       news & changelog entries
src/config/site.ts      brand, navigation, public switches, analytics (off by default)
src/pages/              routes (Astro)
src/components/         layout, product visuals, React islands (cart, forms, purchases)
src/styles/             design tokens + system (see DESIGN.md)
server/                 store API: checkout, webhooks, licenses, downloads, contact
scripts/                link checker, privacy checker, production-like local server
docs/                   payments, licensing protocol, product schema, deploy
```

## Docs

- [HOW-TO-ADD-A-PRODUCT.md](HOW-TO-ADD-A-PRODUCT.md) and [docs/PRODUCT-SCHEMA.md](docs/PRODUCT-SCHEMA.md)
- [docs/PAYMENTS.md](docs/PAYMENTS.md) — provider comparison, recommendation, adapter
- [docs/LICENSING-AND-DELIVERY.md](docs/LICENSING-AND-DELIVERY.md) — flow and EA-side protocol
- [docs/DEPLOY.md](docs/DEPLOY.md) — nginx, systemd, backups
- [DESIGN.md](DESIGN.md) — the design system
- [.env.example](.env.example) — every setting, empty

## House rules for this public repo

- No secrets in the repo. Keys live in the server's env file only.
- No personal details anywhere — code, comments, images, commit messages. Run
  `npm run check:privacy` before committing (it fails on image metadata, email
  addresses and key-like strings; add names that must never appear to a local,
  git-ignored `.privacy-denylist`).
- No invented results, testimonials, ratings, customer counts or urgency tricks. The
  “Verified results” section only renders when real report files are listed.
- Analytics are off by default; only cookieless providers can be switched on
  (`src/config/site.ts`).
