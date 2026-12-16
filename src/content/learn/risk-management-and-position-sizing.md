---
title: "Risk management and position sizing"
description: "How to size a position from a fixed risk per trade, find tick value in MT5, and keep total exposure within limits you set."
published: 2026-12-15
level: beginner
order: 9
tags: [risk, position-sizing, mt5]
---

Position sizing answers one question: how many lots can you trade so that, if the stop loss is hit, you lose the amount you decided in advance? The answer depends on three numbers. This guide shows where to find them in MetaTrader 5 and how to combine them.

## Risk per trade

Start with the amount you are prepared to lose on a single trade. Express it as a percentage of equity, then convert it to money.

- Equity: $10,000
- Risk per trade: 1%
- Risk amount: $100

Using a percentage means the risk amount shrinks after losses and grows after gains. Using equity rather than balance means open positions are taken into account.

The right percentage is a personal decision. It depends on your strategy, how many trades you take, how many may be open at once, and any account rules you must respect. This guide does not recommend a number.

## The position size formula

```
position size (lots) = risk amount ÷ (stop distance × value per point per lot)
```

- **Risk amount** is in your account currency.
- **Stop distance** is the distance from entry to stop loss, measured in points or ticks.
- **Value per point per lot** is how much one point of movement is worth, in account currency, for a position of one lot.

The first two you choose. The third comes from the symbol.

## Finding the numbers in MT5

Open the symbol's specification. In Market Watch, right-click the symbol and choose **Specification**. The window lists, among other things:

| Field | Meaning |
|---|---|
| Digits | Number of decimal places in the price |
| Contract size | Units of the base asset in one lot |
| Tick size | Smallest possible price change |
| Tick value | Value of one tick for one lot, in the profit currency or account currency |
| Minimal volume, Maximal volume, Volume step | Allowed lot sizes |
| Stops level | Minimum stop distance from the current price, in points |

Not every symbol shows every field in the same way, and the layout differs between builds. If tick value is not shown, calculate it:

```
tick value = contract size × tick size
```

This gives the value in the symbol's profit currency. If that is not your account currency, convert it at the current exchange rate.

In MQL5, the same values are available through `SymbolInfoDouble` with `SYMBOL_TRADE_TICK_VALUE`, `SYMBOL_TRADE_TICK_SIZE` and `SYMBOL_TRADE_CONTRACT_SIZE`.

> A point and a pip are not the same thing. On a five-digit EURUSD quote, one point is 0.00001 and one pip is conventionally 0.0001, or ten points. Always check which unit a tool or an input uses.

## Worked example: EURUSD

These numbers are typical for a standard account, but brokers differ. Check your own specification.

**Assumptions:**

- account currency: USD
- equity: $10,000, risk 1%, so the risk amount is $100
- price quoted to 5 digits; tick size 0.00001
- contract size: 100,000 units
- tick value: 100,000 × 0.00001 = $1.00 per tick per lot (USD is the profit currency, so no conversion is needed)
- stop distance: 25 pips = 0.00250 = 250 ticks

**Calculation:**

1. Loss per lot if the stop is hit: 250 ticks × $1.00 = $250
2. Position size: $100 ÷ $250 = **0.40 lots**
3. Round down to the volume step. With a step of 0.01, 0.40 stays 0.40.

If the stop were 40 pips instead, the loss per lot would be $400, and the position size $100 ÷ $400 = 0.25 lots. A wider stop means a smaller position for the same risk.

## Worked example: XAUUSD

Gold contracts vary more between brokers than currency pairs do. The contract size may be 100 troy ounces, 10, or 1. Check yours.

**Assumptions:**

- account currency: USD
- equity: $10,000, risk 1%, so the risk amount is $100
- price quoted to 2 digits; tick size 0.01
- contract size: 100 oz
- tick value: 100 × 0.01 = $1.00 per tick per lot
- stop distance: $5.00 in price = 500 ticks

**Calculation:**

1. Loss per lot if the stop is hit: 500 ticks × $1.00 = $500
2. Position size: $100 ÷ $500 = **0.20 lots**
3. Round down to the volume step.

If your broker uses a contract size of 10 oz, the tick value is $0.10 and the loss per lot is $50. The same risk would then allow 2.00 lots. The formula is the same; the input changed. This is why copying a lot size from someone else's setup is unreliable.

## Rounding

Always round down to the volume step, never up. Rounding up increases risk beyond what you decided. If the calculated size is below the minimum volume, the trade cannot be taken at that risk. Either widen your risk deliberately or skip the trade.

## Leverage sets margin, not risk

Leverage determines how much margin a position ties up. It does not change how much you lose per point.

Using the EURUSD example at a price of 1.08000:

| Leverage | Notional value of 0.40 lots | Margin required (approx.) | Loss if the 25-pip stop is hit |
|---|---|---|---|
| 1:30 | $43,200 | $1,440 | $100 |
| 1:100 | $43,200 | $432 | $100 |
| 1:500 | $43,200 | $86.40 | $100 |

Margin calculation methods vary by symbol and broker; the figures above use the simple notional ÷ leverage approach for illustration.

Higher leverage makes it possible to open larger positions with the same equity. That is where the danger lies. The position size formula, not the leverage, should decide your volume.

## Correlated exposure

Two positions on different symbols can carry nearly the same risk. Long EURUSD and long GBPUSD both lose if the US dollar strengthens. Correlations also change over time, so a pair that moved independently last month may not do so this month.

If you risk 1% on each of three positions that tend to move together, a single move can cost close to 3%. Treat correlated positions as one larger position when you think about risk. Some traders cap risk per currency or per theme as well as per trade.

## Daily loss limits and maximum open risk

Per-trade risk is one layer. Two more help:

- **Maximum open risk** is the total you would lose if every open position hit its stop at once. Add up the risk of each position. Set a cap and do not open new trades that would exceed it.
- **Daily loss limit** is the most you allow yourself to lose in one day, after which you stop. Funded-account rules often impose one; it is a useful rule even without them. See [protect your account from drawdown rules](/learn/protect-your-account-from-drawdown-rules/).

## Stops are not guaranteed

A stop loss is an instruction to close at the next available price once the stop price is reached. It is not a promise of that price.

- **Gaps.** If the market opens beyond your stop, the position closes at the opening price, which may be much worse.
- **Slippage.** In fast markets, the fill can be some distance from the stop price.
- **Spread.** Sell stops trigger on the bid and buy stops on the ask. A wide spread can trigger a stop that the chart's bid line never touched.

Your planned risk is therefore an approximation. Size positions so that a loss somewhat larger than planned is still acceptable.

## What automation can and cannot do

Trade management tools can apply rules consistently: a loss guard can close positions at a set equity level, and a trailing stop can move the stop exactly as configured. See [how trailing stops work](/learn/how-trailing-stops-work/) and [break-even logic explained](/learn/break-even-logic-explained/).

Automation enforces rules. It does not make the underlying trading decisions profitable, and it does not remove market risk. Read the [risk disclaimer](/legal/risk-disclaimer/).

## Checklist

- Decide your risk per trade as a percentage of equity, and convert it to money.
- Measure the stop distance in the same unit as the tick value: ticks or points, not pips unless converted.
- Read contract size, tick size and tick value from the symbol's specification.
- Convert tick value to your account currency if needed.
- Calculate lots = risk amount ÷ (stop distance × value per tick per lot).
- Round down to the volume step and check the minimum volume.
- Treat correlated positions as one combined risk.
- Cap maximum open risk and set a daily loss limit.
- Remember that stops can fill worse than their price.
