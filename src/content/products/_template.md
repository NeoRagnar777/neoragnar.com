---
# ─────────────────────────────────────────────────────────────────────────────
# PRODUCT TEMPLATE — copy this file to <slug>.md (lowercase, dashes), e.g.
# "equity-guard.md" → page /products/equity-guard/. Files starting with "_" are
# ignored. Full field reference: docs/PRODUCT-SCHEMA.md. Step-by-step guide:
# HOW-TO-ADD-A-PRODUCT.md. Delete the lines you don't need.
# ─────────────────────────────────────────────────────────────────────────────

name: Example Tool                      # required
status: draft                           # draft | coming-soon | available | retired
type: trade-manager                     # trade-manager | account-protector | visual-tool | utility | automated-ea
visual: trailing                        # generated art when no cover: protector | trailing | breakeven | partials | hud
featured: false                         # show on the home page
order: 50                               # lower = earlier in lists
tagline: One line that says what it is.
summary: One or two sentences for cards, search results and social previews (max 220 characters).

# cover: ./example-tool/cover.png       # optional image next to this file; metadata is stripped at build
# coverAlt: Describe the image
# gallery:
#   - src: ./example-tool/settings.png
#     alt: The tool's input dialog
#     caption: Inputs tab with the default .set loaded

version: 1.0.0                          # omit until released
releaseDate: 2027-01-15
symbols: [Any]                          # or e.g. [XAUUSD, EURUSD]
timeframes: [Any]

highlights:
  - Short benefit-free facts, e.g. "Moves the real stop-loss on the server"

behaviour:                              # the heart of the page: precisely what it does to a position
  - when: Profit reaches the start distance
    then: Sets the stop-loss the trail distance behind price.
neverDoes:
  - Never opens a trade.

audience:
  for:
    - Who it suits
  notFor:
    - Who should not buy it

requirements:
  platform: MetaTrader 5 desktop terminal (Windows, or a Windows VPS)
  accountTypes: [hedging, netting]
  brokers: Any MT5 broker that allows Expert Advisors
  minBalance: None
  vps: recommended                      # required | recommended | optional | not-needed
  vpsNote: The tool only acts while the terminal is running.
  other:
    - Algo trading enabled

inputs:
  - group: Trailing
    name: TrailStartPoints
    default: "200"
    description: Profit in points before trailing starts.

installation: []                        # leave empty to use the standard six steps

changelog:
  - version: 1.0.0
    date: 2027-01-15
    notes:
      - First release.

faq:
  - q: A question buyers actually ask
    a: A straight answer.

pricing:
  currency: USD
  # note: Prices exclude VAT where applicable.
  plans:
    - id: single                        # lowercase id, never change it after the first sale
      name: Single account
      price: 79                         # one-time; omit to show "Price at launch"
      # termDays: 365                   # omit = lifetime license
      liveAccounts: 1
      demoAccounts: unlimited
      accountChangesPerYear: 3
      # updatesDays: 365                # omit = updates while the license is valid
      includes:
        - .ex5 file and .set presets
      highlight: true

licenseNotes: []

# Verified results — leave EMPTY unless you have real, complete report files.
# The section is not rendered at all while this list is empty.
results: []
#  - title: Strategy Tester report, visual-mode behaviour check
#    kind: backtest-report               # backtest-report | forward-test | live-statement | third-party-verified
#    file: /results/example-tool/2027-01-tester-report.html   # file in public/results/…, scrubbed of account names/numbers
#    period: 2026-01-01 to 2026-12-31
#    symbol: EURUSD
#    modelling: Every tick based on real ticks

seo:
  title: Example Tool — trailing-stop manager for MT5
  description: Up to 170 characters for search results.
---

Write "what it does, in plain words" here, in Markdown. Two to four short paragraphs: the
problem, what the tool does about it, and the limits of what it can do.
