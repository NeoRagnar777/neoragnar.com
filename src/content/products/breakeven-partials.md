---
# PLACEHOLDER — planned product, not released.
name: Break-even & Partials
status: coming-soon
type: trade-manager
visual: breakeven
featured: true
order: 30
tagline: Move to break-even and scale out at levels you set in advance.
summary: Planned trade manager that moves the stop to break-even plus an offset and closes parts of a position at fixed targets. It never opens a trade.
symbols: [Any]
timeframes: [Any]
highlights:
  - Break-even trigger in points or as a multiple of the initial risk (R)
  - Offset above entry so the stop also covers spread and commission
  - Up to three partial-close targets, rounded to the symbol's volume step
  - Works on hedging and netting accounts (planned)
behaviour:
  - when: Profit reaches the break-even trigger
    then: Moves the stop-loss to the entry price plus the offset you set.
  - when: Price reaches a partial-close target
    then: Closes the percentage of the position you set for that target, rounded down to the symbol's volume step.
  - when: The remaining volume would be below the symbol's minimum
    then: Skips that partial close and logs why.
neverDoes:
  - Never opens a trade.
  - Never adds to a position.
  - Never moves a stop-loss further away from price.
audience:
  for:
    - Traders who plan their exits before entry and want them carried out the same way every time
  notFor:
    - Anyone looking for entries or signals
requirements:
  platform: MetaTrader 5 desktop terminal (Windows, or a Windows VPS)
  vps: recommended
seo:
  description: Break-even & Partials is a planned MT5 trade manager — break-even plus offset and up to three partial closes. Never opens trades. Coming soon.
---

Break-even & Partials is a planned tool. This page describes the intended behaviour; details may change before release.
