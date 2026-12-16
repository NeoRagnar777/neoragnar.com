---
# PLACEHOLDER — planned product, not released.
name: Trail Manager
status: coming-soon
type: trade-manager
visual: trailing
featured: true
order: 20
tagline: Trailing stops that keep running the way you configured them.
summary: Planned trailing-stop manager for positions you open yourself. Points, ATR or candle-based trailing with a start distance and a step. It never opens a trade.
symbols: [Any]
timeframes: [Any]
highlights:
  - Start distance, trail distance and minimum step, per symbol or for the whole account
  - Trail by fixed points, by ATR, or behind recent candle highs and lows
  - Moves the real stop-loss on the broker server, not a hidden one
  - Respects the broker's stop and freeze levels
behaviour:
  - when: A position's profit reaches the start distance
    then: Starts trailing — sets the stop-loss the trail distance behind the current price.
  - when: Price moves further in your favour by at least the step
    then: Moves the stop-loss forward by that amount. It never moves a stop backwards.
  - when: The new stop would be inside the broker's stop level
    then: Waits and tries again on the next tick that allows it.
neverDoes:
  - Never opens a trade.
  - Never widens a stop-loss.
  - Never manages positions you excluded by symbol or magic number.
audience:
  for:
    - Manual traders who want a consistent, rules-based exit on winning trades
    - Traders who use other EAs and want trailing handled separately
  notFor:
    - Anyone looking for entries or signals
requirements:
  platform: MetaTrader 5 desktop terminal (Windows, or a Windows VPS)
  vps: recommended
  vpsNote: The stop only moves while the terminal is running.
faq:
  - q: Is this the same as MT5's built-in trailing stop?
    a: The idea is the same, but the built-in trailing stop only uses a fixed distance. Trail Manager is planned to add a start distance, a step, ATR and candle-based modes, and per-symbol settings.
seo:
  description: Trail Manager is a planned MT5 trailing-stop manager — points, ATR or candle-based trailing for trades you open. Never opens trades. Coming soon.
---

Trail Manager is a planned tool. This page describes the intended behaviour; details may change before release. Prices, license options, inputs and test material are published at launch.
