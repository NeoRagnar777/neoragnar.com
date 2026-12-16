---
# PLACEHOLDER — planned product, not released. See HOW-TO-ADD-A-PRODUCT.md.
name: Protector
status: coming-soon
type: account-protector
visual: protector
featured: true
order: 10
tagline: An equity guard for the account, not a trading system.
summary: Planned account-protection tool. Watches equity against a daily-loss limit and an overall floor, and closes and locks when a limit is hit. It never opens a trade.
symbols: [Any]
timeframes: [Any]
highlights:
  - Daily loss limit measured on equity, with a reset time you set to your broker's server clock
  - Overall equity floor, fixed or trailing
  - Closes open positions and deletes pending orders when a limit is reached
  - Locks for the rest of the trading day so the limit stays a limit
behaviour:
  - when: Equity falls to the daily-loss level you set (for example 4% below the day's starting equity)
    then: Closes every open position on the account and deletes pending orders, then blocks new positions from being kept open until the next reset time.
  - when: Equity falls to the overall floor
    then: Same as above, and stays locked until you unlock it by hand.
  - when: The daily reset time on the broker server passes
    then: Records the new day's starting equity and lifts the daily lock.
  - when: A position is opened while the account is locked
    then: Closes it immediately and writes the reason to the Experts log.
neverDoes:
  - Never opens a trade.
  - Never changes your stop-loss or take-profit while the account is within its limits.
  - Never promises that losses stop exactly at the limit — gaps, slippage and a closed terminal can carry equity past it.
audience:
  for:
    - Traders on accounts with a daily-loss or maximum-drawdown rule who want a hard, automatic backstop
    - Anyone who wants the platform to enforce a loss limit they already decided on
  notFor:
    - Traders looking for a system that finds or places trades
    - Anyone expecting a guarantee that a prop-firm rule can never be broken
requirements:
  platform: MetaTrader 5 desktop terminal (Windows, or a Windows VPS)
  vps: recommended
  vpsNote: A protection rule only works while the terminal is running and connected.
  other:
    - Algo trading enabled in the terminal
    - Broker server time known (the daily reset uses it)
inputs:
  - group: Daily limit
    name: DailyLossPercent
    default: "4.0"
    description: Planned. Daily loss, in percent of the day's starting equity, that triggers close-all and lock.
  - group: Daily limit
    name: ResetTime
    default: "00:00"
    description: Planned. Broker-server time at which a new day starts.
  - group: Overall floor
    name: FloorMode
    default: Fixed
    description: Planned. Fixed floor, or trailing from the highest equity reached.
  - group: Overall floor
    name: FloorPercent
    default: "8.0"
    description: Planned. Distance of the floor below the starting (or highest) equity, in percent.
faq:
  - q: Does Protector place or close trades on its own?
    a: It never places a trade. It closes positions only when one of your limits is reached, or when a position is opened while the account is locked.
  - q: Can it guarantee I will not break a prop-firm rule?
    a: No. It reacts to equity as the terminal sees it. A price gap, slippage, a widening spread, or a terminal that is closed or offline can carry losses past the limit. Set its limits with a buffer inside your firm's rules.
seo:
  description: Protector is a planned MT5 account-protection tool — a daily-loss and equity-floor guard that never opens trades. Coming soon.
---

Protector is a planned tool. The details on this page describe what it is being built to do and may change before release. Prices, license options, the final input list and verified test material are published at launch.

The idea is simple: you decide your loss limits once, and the terminal enforces them every second it is running — including on the days when you would rather not.
