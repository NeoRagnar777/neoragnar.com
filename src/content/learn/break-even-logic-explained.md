---
title: "Break-even logic explained"
description: "How a break-even stop works in MT5: trigger distance, offset for costs, timing, and how it interacts with partial closes and trailing stops."
published: 2026-12-15
level: beginner
order: 3
tags: [break-even, stop-loss, trade-management]
---

Moving a stop loss to break-even means moving it to, or slightly beyond, the price at which the position was opened. Once that is done, if price comes back, the position closes at roughly zero instead of at a loss.

The concept is simple. The useful questions are when to do it, where exactly to put the stop, and how it fits with other exit rules.

## The two parameters

### Trigger distance

How far price must move in your favour before the stop is moved. For a buy, this is measured from the open price to the current Bid. For a sell, from the open price to the current Ask.

A trigger of 200 points means: once the position is 200 points in profit, move the stop.

### Offset

How far beyond the open price to place the new stop. This is often described as "break-even plus N points".

- For a buy: `new SL = open price + offset`
- For a sell: `new SL = open price − offset`

An offset of zero places the stop exactly at the open price. A positive offset places it on the profitable side, to cover costs. A tool should only ever move the stop to a better level than the current one. If your stop is already beyond the break-even level, nothing should change.

## Why exact break-even is not zero

A stop at the exact open price does not return you to where you started. Several costs remain.

### Commission

Many accounts charge a commission per lot. It is usually charged on entry, on exit, or split between both. A stop at the open price recovers none of it.

### Swap

If the position is held past the daily rollover, swap is credited or debited. Negative swap accumulates for every night the position stays open.

### Slippage

A stop loss closes at the market once the level is reached. The fill can be worse than the stop price, especially in fast markets or over gaps.

### What about the spread

A common belief is that a break-even stop "loses the spread". Strictly, the spread was paid when you entered: a buy opens at Ask and closes at Bid, so the position starts in loss by the spread. If a buy's stop sits at the open price, it triggers when Bid reaches that price. The gross result at that fill is zero.

Spread still matters in two ways:

- **Sell positions close at Ask.** The chart shows Bid. A sell's break-even stop can trigger while the Bid line is still below the open price by the spread.
- **Spread widening.** Around rollover or news, the spread can widen sharply. For sells, a wider spread raises the Ask and can hit the stop without the Bid moving.

> A stop at exactly the open price usually ends in a small net loss after commission, swap and any slippage. If you want a true zero, you need an offset.

## Calculating an offset

The offset in points should cover the costs you expect, plus a small buffer.

```
offset (points) = (commission + expected negative swap) / (value of one point for your volume) + buffer
```

The value of one point depends on the symbol, the volume and your account currency. In MetaTrader 5 it comes from the symbol's tick size and tick value, which you can see in the symbol specification.

### Worked example

Assumptions for this example:

- Symbol: EURUSD, quoted with five decimals. One point is 0.00001. One pip is 10 points.
- Account currency: USD.
- Volume: 0.50 lots.
- Commission: 7.00 USD per lot, round turn. Your account terms may differ.
- No swap, because the position is closed on the same day.

Step 1. Commission for this position: `0.50 × 7.00 = 3.50 USD`.

Step 2. Value of one point. For one standard lot of EURUSD, one point is worth 1.00 USD in a USD account. At 0.50 lots, one point is worth 0.50 USD.

Step 3. Points needed to cover commission: `3.50 / 0.50 = 7 points`.

Step 4. Add a buffer for slippage, for example 3 points. Offset: 10 points (1 pip).

So a buy opened at 1.08500 would have its break-even stop at 1.08510. A sell opened at 1.08500 would have it at 1.08490.

With a trigger of 200 points, the buy's stop moves when Bid reaches 1.08700. At that moment the new stop is 190 points below Bid.

> Check whether commission is quoted per side or round turn, and per lot or per million traded. The calculation is the same, but the number changes. If the account currency is not the symbol's quote currency, the point value changes with the exchange rate.

## Broker stop levels

The new stop must respect the symbol's stop level (`SYMBOL_TRADE_STOPS_LEVEL`). For a buy, the SL must be at least that many points below Bid. For a sell, at least that many points above Ask.

This only causes problems when the trigger distance is very close to the offset. In the example above, the stop is 190 points from price when it is moved. Unless the stop level is larger than that, the request is accepted.

The freeze level (`SYMBOL_TRADE_FREEZE_LEVEL`) can also block a modification when price is very close to the existing stop. Both values are in the symbol specification. See [How trailing stops work](/learn/how-trailing-stops-work/) for more detail.

## Timing

The trigger distance is the main decision. It controls a trade-off.

- **Early trigger.** The position is protected sooner. Ordinary price fluctuations return to the open price more often, so more positions close at break-even that might otherwise have continued.
- **Late trigger.** Positions have more room. The original stop loss stays in charge for longer, so more positions that went into profit can still close at the full loss.

Neither is better in general. Some traders tie the trigger to the size of the initial stop, for example moving to break-even once profit equals the initial risk. Others use a fixed distance, or volatility, or a market-structure condition. Whatever you choose, apply it consistently so you can evaluate it.

Some tools also allow a time condition, such as moving to break-even after a number of bars, or only during certain sessions. These are variations on the same idea.

## Combining with partial closes

Break-even is often paired with a partial close at the same trigger. For example, at a set profit distance, close half the position and move the stop on the remainder to break-even plus an offset.

Points to check when combining them:

- **Order of operations.** Most tools do the partial close and the stop modification as two separate requests. If one is rejected, the other may still go through. Check the Experts and Journal tabs the first few times.
- **Offset after the partial close.** If commission was charged on the full volume at entry, the remaining smaller volume has fewer points of value to cover it. Calculate the offset on the remaining volume if you want the remaining position to cover all costs.
- **Minimum volume.** A partial close is only possible if both the closed and remaining volumes respect the symbol's volume rules. See [Partial closes in MT5](/learn/partial-closes-in-mt5/).

## Interaction with trailing stops

Break-even and trailing are both rules that move the stop loss. When both are active, they must not conflict.

- **Sequenced.** Break-even triggers first. Trailing activates later, once price is further in profit. This is the most common setup.
- **Overlapping.** If the trailing activation is lower than the break-even trigger, trailing may already have moved the stop beyond break-even. The break-even rule should then do nothing, because it would make the stop worse.
- **Two tools.** If one EA handles break-even and another handles trailing on the same position, each may overwrite the other's stop. Use one tool for both, or make sure their rules cannot overlap.

A correctly written manager compares the candidate stop with the current stop and only moves it in the profitable direction.

## Client-side and server-side

A break-even rule executed by an EA runs in your terminal. Once the stop has been moved and accepted, the new stop loss is stored on the broker's server and stays there even if the terminal closes.

Before the trigger is reached, nothing has been sent. If the terminal is offline when price passes the trigger, the stop is not moved. Tools that use virtual or hidden stops do not send the stop at all, so there is no server-side protection while the terminal is offline. See [VPS basics for MT5](/learn/vps-basics-for-mt5/).

## Checklist

- Decide the trigger distance and apply it consistently.
- Calculate an offset that covers commission, expected swap and a small slippage buffer.
- Confirm whether commission is per side or round turn, and in which currency.
- Remember that sell stops trigger on Ask, and spread widening can hit them.
- Check the symbol's stop level and freeze level.
- If combining with a partial close, calculate the offset on the remaining volume.
- Make sure break-even and trailing rules do not overwrite each other.
- Confirm in the Experts and Journal tabs that modifications are accepted.
- Remember that a break-even stop is still subject to slippage and gaps. It is not a guarantee of zero loss.
