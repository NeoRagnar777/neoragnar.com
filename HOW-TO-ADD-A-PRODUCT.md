# How to add a product

Adding a product means adding **one file** (plus optional images). The website, the
catalog filters, the sitemap, the social-preview image, the structured data and the
store API's price list all read from that file.

## 1. Create the file

```bash
cp src/content/products/_template.md src/content/products/equity-guard.md
```

The file name becomes the URL: `equity-guard.md` → `/products/equity-guard/`. Use
lowercase letters, digits and dashes. **Never rename a product after its first sale** —
licenses are stored against this slug.

## 2. Fill it in

Every field is explained in [docs/PRODUCT-SCHEMA.md](docs/PRODUCT-SCHEMA.md). The ones
that matter most:

| Field | What to write |
|---|---|
| `status` | `draft` while writing (visible only on your machine), `coming-soon` to list it with a Notify-me form, `available` to sell it, `retired` to stop selling. |
| `behaviour` | The core of the page: “**when** this happens → **it** does that to the position”. Be exact. This is what buyers rely on. |
| `neverDoes` | What the tool never does (“never opens a trade”, “never widens a stop”). |
| `inputs` | Every input with its real default and a one-line description. |
| `pricing.plans` | One entry per license option: price, `liveAccounts`, `demoAccounts`, `accountChangesPerYear`, and `termDays` (omit for lifetime). |
| `changelog` | One entry per released version, newest anywhere — the page sorts them. |
| `results` | **Leave empty** unless you have real, complete report files (see step 4). |

The text below the `---` line is the “What it does, in plain words” section, in Markdown.

## 3. Images (optional)

Put images in a folder next to the file and reference them relatively:

```
src/content/products/equity-guard.md
src/content/products/equity-guard/cover.png
```

```yaml
cover: ./equity-guard/cover.png
coverAlt: The equity guard panel on a EURUSD chart
```

Images are resized and re-encoded at build time, which drops EXIF/XMP metadata. Before
committing, still run `npm run check:privacy` — it fails on any image in the repo that
carries metadata (`npm run check:privacy -- --fix` strips it).

**Screenshots of MT5 show your account number, name and broker** in the Navigator,
the title bar and the Toolbox. Crop or blur them before adding.

Without a cover image the page uses a generated diagram (`visual:` field).

## 4. Verified results (only if real)

The section is **not rendered at all** while `results` is empty. To add one:

1. Save the complete report (e.g. the Strategy Tester HTML report with its images) to
   `public/results/equity-guard/`.
2. **Scrub it**: tester and account reports include the account holder’s name, account
   number and broker. Remove or replace them before committing — this repo is public.
3. Add an entry with `title`, `kind`, `file` (or `url` for a third-party verified page),
   `period` and the conditions (`symbol`, `broker`, `modelling`).

Never publish cherry-picked periods, partial reports or numbers without the file.

## 5. Release files (for buyers to download)

Release files are **not** in this repo. On the server, put them in the store API’s
files folder:

```
$FILES_DIR/equity-guard/1.0.0/EquityGuard.ex5
$FILES_DIR/equity-guard/1.0.0/EquityGuard-default.set
```

The folder name must match a `version` in the changelog — that is how the update
window decides which builds a license may download.

## 6. Check, preview, publish

```bash
npm run dev            # preview at http://localhost:4321/products/equity-guard/
npm run build          # type-checks every content file and checks every link
npm run check:privacy  # no metadata, no addresses, no secrets
npm test               # store API tests
```

A schema mistake stops the build with the file name and the field, for example
`products → equity-guard: pricing.plans.0.liveAccounts: Expected number`.

To start selling: set `status: available`, give each plan a `price`, make sure the
release files are on the server, and redeploy the site and restart the store API (it
reads prices at start-up). Add a `src/content/news/` entry for the release.
