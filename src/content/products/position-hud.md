---
# PLACEHOLDER — planned product, not released.
name: Position HUD
status: coming-soon
type: visual-tool
visual: hud
order: 40
tagline: See risk, distance to stop and daily P/L on the chart, at a glance.
summary: Planned on-chart panel that shows open risk, distance to stop and target, and the day's result for the account. Display only — it never opens, closes or modifies a trade.
symbols: [Any]
timeframes: [Any]
highlights:
  - Open risk per position and in total, in money and in percent of equity
  - Distance to stop-loss and take-profit in points and in R
  - The day's closed and floating result against your daily limit
  - Compact layout that stays out of the price area
behaviour:
  - when: A position is open on the account
    then: Shows its volume, open risk, distance to stop and target, and current result.
  - when: Equity approaches a daily limit you entered
    then: Changes the limit bar's colour. It does not act on the account.
neverDoes:
  - Never opens, closes or modifies a trade.
  - Never sends data anywhere except the license check.
audience:
  for:
    - Traders who want the numbers that matter in one place on the chart
  notFor:
    - Anyone who needs the tool to act on the account — see Protector for that
requirements:
  platform: MetaTrader 5 desktop terminal (Windows, or a Windows VPS)
  vps: optional
  vpsNote: A display tool is only useful while you are looking at the chart.
seo:
  description: Position HUD is a planned MT5 on-chart panel for open risk, distance to stop and daily P/L. Display only. Coming soon.
---

Position HUD is a planned tool. This page describes the intended behaviour; details may change before release.
