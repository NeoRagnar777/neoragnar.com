---
title: "Partial closes in MT5"
description: "How partial closes work in MetaTrader 5: volume rules and rounding, hedging vs netting accounts, how they appear in history, and costs."
published: 2026-12-15
level: intermediate
order: 4
tags: [partial-close, volume, trade-management]
---

A partial close reduces the volume of an open position without closing all of it. You close 0.50 lots of a 1.00 lot position and 0.50 lots remain open.

In MetaTrader 5 this looks simple from the outside. Underneath, the result depends on the symbol's volume rules and on whether your account uses netting or hedging.

## Volume rules

Every symbol defines three volume properties. You can see them in the symbol specification: right-click the symbol in Market Watch and open its specification.

| Property | MQL5 name | Meaning |
|---|---|---|
| Minimum volume | `SYMBOL_VOLUME_MIN` | The smallest volume a deal can have |
| Volume step | `SYMBOL_VOLUME_STEP` | Volumes must be a multiple of this |
| Maximum volume | `SYMBOL_VOLUME_MAX` | The largest volume for a single deal |

A partial close is itself a deal, so its volume must follow these rules. The volume that remains open must also be a valid volume. In practice:

- The closed volume must be at least the minimum and a multiple of the step.
- The remaining volume must be at least the minimum.

A common setup is minimum 0.01 and step 0.01. Some symbols use different values, for example a minimum of 0.10 or a step of 1. Always read the specification rather than assuming.

### Rounding

Percentages rarely produce valid volumes. A tool has to round.

Example: close 50% of 0.03 lots, with minimum 0.01 and step 0.01.

- 50% of 0.03 is 0.015.
- 0.015 is not a multiple of 0.01.
- Rounding down gives 0.01 closed, 0.02 remaining.
- Rounding up gives 0.02 closed, 0.01 remaining.

Both are valid. They are not the same. Tools usually round down so that they never close more than requested, but you should check what yours does.

More examples with minimum 0.01 and step 0.01:

| Position | Close request | Exact | Rounded down | Remaining |
|---|---|---|---|---|
| 1.00 | 50% | 0.500 | 0.50 | 0.50 |
| 0.10 | 33% | 0.033 | 0.03 | 0.07 |
| 0.03 | 50% | 0.015 | 0.01 | 0.02 |
| 0.02 | 50% | 0.010 | 0.01 | 0.01 |
| 0.01 | 50% | 0.005 | 0.00 | Not possible |

A 0.01 lot position cannot be partially closed when the minimum is 0.01. A 0.02 lot position can be split once. If your plan involves several partial closes, the starting volume must be large enough to allow them.

> When rounding leaves a closed volume of zero, a tool should skip the partial close and say so in the Experts tab. Check what your tool does in this case before relying on it. If it instead closes the minimum volume, the actual percentage closed can be very different from the setting.

## Netting vs hedging accounts

MetaTrader 5 accounts use one of two position accounting systems. Your broker sets this when the account is opened. You can usually see which one you have in the account details shown in the terminal.

### Netting

A netting account holds at most one position per symbol. Every deal on that symbol changes the same position.

- Buying 1.00 lot opens a long position of 1.00.
- Selling 0.40 lots reduces it to 0.60. This is a partial close.
- Selling another 0.60 closes it.
- Selling more than the open volume closes the position and opens one in the opposite direction with the remainder.

So on a netting account, a partial close is simply an opposite deal with a smaller volume than the position. The position keeps its identity and its volume decreases.

> On a netting account, any opposite deal on the same symbol reduces your position, whether you meant it as a partial close or not. An opposite deal larger than the position reverses it. Be careful when running more than one tool or strategy on the same symbol.

### Hedging

A hedging account can hold several positions on the same symbol, including in opposite directions. Each position is separate and has its own ticket, stop loss and take profit.

- A partial close targets one specific position by its ticket.
- It reduces that position's volume. Other positions on the same symbol are not affected.
- Opening a sell does not reduce an existing buy. It creates a second position.

This means a trade manager on a hedging account must decide which positions a rule applies to. Typical options are all positions on the symbol, positions with a certain magic number, or positions without one (opened manually). Read the tool's inputs to see how it selects positions.

## Doing it manually in MT5

To partially close a position yourself, open the position from the Trade tab of the Toolbox, for example by double-clicking it. In the order window, set the volume field to the amount you want to close, then use the close button. Only that volume is closed.

The same volume rules apply. If the requested volume is invalid, the request is rejected.

## How partial closes appear in history

MetaTrader 5 separates orders, deals and positions.

- An **order** is a request to trade.
- A **deal** is an executed trade. Each partial close produces its own deal.
- A **position** is the open exposure that deals create and reduce.

Each deal has an entry type. Opening deals are marked as entry "in". Deals that reduce or close a position are marked as "out". On netting accounts, a deal that reverses a position is marked "in/out".

In the History tab of the Toolbox you can switch between views of positions, deals and orders. In the deals view, a position that was closed in three parts shows one "in" deal and three "out" deals, each with its own volume, price and profit. Each closing deal is linked to the same position identifier.

How the positions view summarises a partly closed position can differ between terminal builds. If you are reconciling results, the deals view is the most detailed record.

For journal-keeping, record each partial close as its own exit with its own price and volume. Averaging them hides what happened.

## Common scale-out plans

A scale-out plan is a set of rules for closing a position in parts. These are common patterns, described neutrally. None is better in general.

- **Single partial at a fixed distance.** Close a set fraction, such as half, at one profit level. Manage the rest with the original target, a trailing stop or break-even.
- **Partial at a multiple of initial risk.** Close a fraction when profit equals the initial stop distance, or a multiple of it. This ties the plan to the size of the stop.
- **Several fixed levels.** Close thirds or quarters at successive levels. This requires a starting volume large enough to split.
- **Partial plus break-even.** Close a fraction and move the stop on the remainder to break-even plus an offset. See [Break-even logic explained](/learn/break-even-logic-explained/).
- **Partial plus trailing.** Close a fraction at a level and trail the remainder. See [How trailing stops work](/learn/how-trailing-stops-work/).

Each plan changes the distribution of outcomes. Closing early reduces the size of exits that reach a far target and increases the number of trades that end with some profit locked in. Whether that suits you is a question of your own testing and preferences, not a rule. The [Strategy Tester](/learn/test-a-trade-manager-in-the-strategy-tester/) can help compare plans on historical data.

## Commissions and costs

Commission on most accounts is charged per lot traded. A partial close of 0.50 lots and a later close of 0.50 lots usually cost the same in commission as one close of 1.00 lot.

This is not universal. Check your account terms for:

- A minimum commission per deal. Several small closes can then cost more than one larger close.
- Commission charged at entry on the full volume, rather than split between entry and exit.

Spread is paid once, at entry, on the full volume. Each closing deal receives the market price at that moment. Slippage can apply to each closing deal separately.

## Checklist

- Read the symbol's minimum volume and volume step in its specification.
- Make sure both the closed volume and the remaining volume are valid.
- Know whether your tool rounds down or up, and what it does when rounding gives zero.
- Start with enough volume to allow every partial close in your plan.
- Know whether your account is netting or hedging.
- On netting accounts, remember any opposite deal on the symbol reduces the position.
- On hedging accounts, know which positions your tool selects.
- Use the deals view in History to review each partial close separately.
- Check your account terms for minimum commission per deal.
