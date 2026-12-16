---
title: "How trailing stops work"
description: "The exact logic of a trailing stop in MT5: activation, distance and step, the main trailing methods, broker limits, spread and a worked example."
published: 2026-12-15
level: intermediate
order: 2
tags: [trailing-stop, stop-loss, trade-management]
---

A trailing stop is a stop loss that moves in the direction of a profitable trade and never moves back. It follows price at a set distance. If price reverses by that distance, the stop is hit and the position closes.

That is the whole idea. The details are in when it starts moving, how far behind price it sits, how often it updates, and who is responsible for moving it.

## The three parameters

Most trailing implementations use three numbers. Names vary between tools, but the logic is consistent.

### Activation (start) distance

How far price must move in your favour before trailing begins. Until then, the stop loss stays where you placed it, or there is none.

For a buy, profit is measured from the open price to the current Bid. For a sell, from the open price to the current Ask.

### Trail distance

How far behind the current price the stop sits once trailing is active. For a buy, the candidate stop is `Bid − trail distance`. For a sell, it is `Ask + trail distance`.

### Step

The minimum improvement required before the stop is actually modified. If the new candidate stop is better than the current stop by less than the step, nothing happens.

The step exists to limit the number of modification requests. Every move of the stop is a separate request to the trade server. Sending one on every tick is unnecessary and some brokers discourage it.

### The rule in one line

For a buy, on each price update:

1. If `Bid − open price < activation`, do nothing.
2. Compute `candidate = Bid − trail distance`.
3. If `candidate − current SL ≥ step` (or there is no SL yet), move the SL to `candidate`.

For a sell, mirror it: use Ask, add the trail distance, and require `current SL − candidate ≥ step`.

The stop only ever moves in the profitable direction. A falling Bid on a buy never lowers the stop.

> Tools differ on what happens at the moment of activation. Some place the first stop at `price − trail distance`. Others place it at the open price or at a fixed lock-in level first and only trail from there. Read the tool's description or test it before relying on it.

## Trailing methods

The rule above uses a fixed distance in points. Other methods replace "trail distance" with something that changes with the market.

| Method | Candidate stop for a buy | Character |
|---|---|---|
| Fixed points | `Bid − N points` | Simple and predictable. Ignores volatility. |
| ATR multiple | `Bid − k × ATR` | Widens when the market is more volatile, narrows when it is quieter. |
| Candle lows (highs for sells) | Lowest low of the last N closed bars, minus a buffer | Follows market structure. Moves in jumps when a bar closes. |
| Moving average | MA value, minus a buffer | Smooth. Can lag far behind price in fast moves. |

Each method still respects the "never move backwards" rule. With ATR, MA or candle methods, the candidate stop may move down on some updates. The trailing logic simply ignores those candidates.

The choice of method and timeframe changes when you exit. None of them is inherently better. The right one depends on what you want the stop to represent.

## Who moves the stop

### MetaTrader 5's built-in trailing stop

MetaTrader 5 has a basic trailing stop. In the Trade tab of the Toolbox, right-click an open position and choose **Trailing Stop**, then pick a distance or set a custom value.

Important properties:

- It runs **client-side**, inside your terminal. The broker's server does not trail anything.
- It only works while the terminal is open and connected. Close the terminal, lose the connection, or shut down the computer, and trailing stops. The last stop loss it set remains on the server.
- It uses a single distance in points. There is no separate step or alternative method.

For anything beyond that, an EA does the work. An EA is also client-side. It also stops when the terminal stops. A VPS keeps the terminal running; see [VPS basics for MT5](/learn/vps-basics-for-mt5/).

### Server-side stop loss vs virtual stops

There are two ways an EA can trail.

**Modifying the real stop loss.** The EA sends a modification request and the new SL is stored on the broker's server. If your terminal disconnects, the last stop is still there and will execute.

**Virtual or hidden stops.** The EA keeps the stop level in its own memory and does not send it to the server. When price reaches the level, the EA sends a market order to close.

Virtual stops have real risks:

- If the terminal closes, crashes, or loses connection, there is no stop at all.
- The close is a market order sent after the level is detected. Latency and slippage apply.
- If several positions trigger at once, requests are sent one after another.

> If you use virtual stops, keep a wider real stop loss on the server as a backstop. A position with no server-side stop depends entirely on your terminal staying online.

## Broker limits: stop level and freeze level

Two symbol properties limit where and when you can place or move a stop.

**Stop level** (`SYMBOL_TRADE_STOPS_LEVEL`) is the minimum distance, in points, between the current price and a new stop loss. For a buy, the SL must be at least this far below Bid. For a sell, at least this far above Ask. If a trailing distance is smaller than the stop level, the modification is rejected. A value of zero means no fixed minimum, although the broker can still reject requests in other conditions.

**Freeze level** (`SYMBOL_TRADE_FREEZE_LEVEL`) is a distance within which a stop that is close to being triggered cannot be modified. If price is within the freeze level of your current SL, the trailing update is rejected until price moves away.

You can see both in the symbol's specification. In Market Watch, right-click the symbol and open its specification. A well-written trailing tool reads these values and does not send requests that will be rejected.

## Spread and which price triggers the stop

MetaTrader 5 charts show the Bid price by default. Positions close at the opposite price to the one they opened at.

- A **buy** opens at Ask and closes at Bid. Its stop loss triggers when **Bid** reaches the stop.
- A **sell** opens at Bid and closes at Ask. Its stop loss triggers when **Ask** reaches the stop.

For sells this matters. The chart shows Bid, but the stop responds to Ask, which is higher by the spread. A sell stop can be hit while the Bid line on the chart is still below it. When the spread widens, for example around rollover or news, sell stops can be triggered without the Bid moving at all.

You can show the Ask line on the chart in the chart properties. It makes sell stops much easier to read.

## Worked example on EURUSD

EURUSD is quoted with five decimal places. One point is 0.00001. One pip is 10 points, or 0.0001.

Settings:

- Activation: 200 points (20 pips)
- Trail distance: 150 points (15 pips)
- Step: 50 points (5 pips)

A buy opens at 1.08500 with an initial stop loss at 1.08300.

| Bid | Profit (points) | Candidate SL | Current SL | Action |
|---|---|---|---|---|
| 1.08650 | 150 | — | 1.08300 | Below activation. Nothing. |
| 1.08700 | 200 | 1.08550 | 1.08300 | Activated. Move SL to 1.08550. |
| 1.08740 | 240 | 1.08590 | 1.08550 | Improvement 40 < step 50. Nothing. |
| 1.08750 | 250 | 1.08600 | 1.08550 | Improvement 50. Move SL to 1.08600. |
| 1.08820 | 320 | 1.08670 | 1.08600 | Improvement 70. Move SL to 1.08670. |
| 1.08760 | 260 | 1.08610 | 1.08670 | Candidate is worse. Nothing. |
| 1.08670 | 170 | — | 1.08670 | Stop hit. Position closes near 1.08670. |

The stop locked in 170 points (17 pips) above the open price, before commission and swap. The exact fill depends on market conditions at that moment.

Notice what the step did. Without it, the stop would have been modified at 1.08740 as well. The step cost up to 49 points of potential lock-in at any moment, in exchange for fewer requests.

## Trade-offs

A trailing stop always trades one thing for another.

- **Tight trail distance.** Locks in more of a move, but normal fluctuations hit it sooner. Positions are closed earlier and more often.
- **Wide trail distance.** Gives the trade room, but gives back more before it closes.
- **Late activation.** The original stop stays in charge for longer.
- **Large step.** Fewer requests, but the stop lags further behind.

None of these settings is more profitable in general. They produce different exits. Test them on your own instruments and timeframes, for example in the [Strategy Tester](/learn/test-a-trade-manager-in-the-strategy-tester/).

## Gaps and slippage

A stop loss is an instruction to close at the market once the level is reached. It is not a guaranteed price.

- If the market gaps past your stop, for example over a weekend, the position closes at the first available price, which can be well beyond the stop.
- In fast markets the fill can be worse than the stop level.
- A trailing stop does not change this. It only changes where the stop is.

> A trailing stop manages exits. It does not limit the size of a gap or guarantee a price. Position size still determines how much a bad fill costs. See [Risk management and position sizing](/learn/risk-management-and-position-sizing/).

## Summary

- A trailing stop follows price at a fixed or calculated distance and never moves back.
- Activation sets when it starts, distance sets how far behind it sits, and step sets how often it updates.
- Methods include fixed points, ATR, candle highs and lows, and moving averages. None is better by default.
- MT5's built-in trailing stop and any trailing EA run in the terminal and stop when it stops. Stops already sent to the server remain.
- Virtual stops are not on the server. Keep a real backstop if you use them.
- Stop level and freeze level can block modifications.
- Buys close at Bid, sells close at Ask. Spread widening can trigger sell stops.
- Gaps and slippage apply to every stop, trailing or not.
