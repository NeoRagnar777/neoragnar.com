---
title: "Protect your account from drawdown rules"
description: "How daily loss limits, static and trailing drawdown, and other evaluation rules work, and how an equity guard enforces them."
published: 2026-12-15
level: intermediate
order: 6
tags: [risk, drawdown, prop-rules, protection]
---

Funded-account programmes and evaluation challenges share a common set of rules. The details differ between firms, and the details are what end accounts. This guide explains the common rule types in general terms, then shows how an equity guard enforces a limit and where it can fall short.

Nothing here replaces your firm's written rules. Read them, and when a definition is ambiguous, ask the firm in writing.

## Daily loss limit

A daily loss limit caps how much the account may lose within one trading day. Three questions decide what it means in practice.

### What is it measured against?

- **Balance-based.** The limit applies to closed results only. Floating losses on open positions do not count until they are realised.
- **Equity-based.** The limit applies to equity, which is balance plus floating profit or loss. A position that is deep in loss can breach the limit without ever being closed.
- **Hybrid.** Some rules take the higher of balance or equity at the start of the day as the reference, then measure current equity against it.

Assume floating losses count unless the rules clearly say otherwise. That is the stricter reading and the safer one.

### How large is it?

The limit is usually a percentage. Check what it is a percentage of:

- the initial account size, which gives a fixed amount every day, or
- the balance or equity at the start of the current day, which gives an amount that changes daily.

### When does the day reset?

The "day" is rarely your local calendar day. It is usually defined by a specific server time, often the broker's daily rollover. That time may shift by an hour when the server observes daylight saving time and your location does not, or the reverse.

> Find out exactly when your firm's day resets and in which time zone. Write it down. A loss taken five minutes before the reset and a loss taken five minutes after it may belong to different days.

## Maximum drawdown

The maximum drawdown is the overall loss the account may never exceed. It comes in two main forms.

### Static drawdown

The floor is fixed. On a $100,000 account with a 10% static maximum drawdown, equity (or balance, depending on the rule) must never fall below $90,000. Profits raise your distance from the floor. The floor itself does not move.

### Trailing drawdown

The floor follows the account upward. Each new high moves the floor up by the same amount. Two variations matter:

- **Trailing from the highest balance.** Only closed results move the floor.
- **Trailing from the highest equity.** Unrealised peaks also move the floor. A trade that runs into profit and then returns to break even can leave you much closer to the floor than before it opened.

Many trailing rules stop trailing once the floor reaches the starting balance. After that the floor stays locked at the starting balance. Others never lock. Check which applies.

| Rule type | Floor moves? | What moves it | Typical lock |
|---|---|---|---|
| Static | No | Nothing | Not applicable |
| Trailing, balance | Up only | New closed-balance highs | Sometimes at starting balance |
| Trailing, equity | Up only | New equity highs, including floating | Sometimes at starting balance |

## Other common rules

### Consistency rules

A consistency rule limits how much of your total profit may come from a single day or a single trade. It is meant to stop one oversized trade from passing an evaluation. The threshold and the way it is calculated vary. Some rules block a payout rather than end the account.

### News trading restrictions

Some programmes forbid opening or closing trades within a window around scheduled high-impact economic releases. Some also restrict holding positions through those releases. Know which events are covered, how wide the window is, and whether an automated close inside the window counts as a violation.

### Weekend and overnight holding

Some accounts must be flat before the weekend close. Others allow holding but warn about gap risk. If your account must be flat, a forgotten pending order that fills late on Friday can be a violation on its own.

### Expert Advisors, trade managers and copy trading

Rules on automation vary widely. Some programmes allow any Expert Advisor. Some allow trade management tools but forbid automated entries. Some forbid copy trading between accounts or specific strategy types. Check whether your firm allows Expert Advisors and trade managers before attaching anything to a funded or evaluation account.

### Minimum trading days

Many evaluations require a minimum number of days on which at least one trade was placed. Check how a "trading day" is counted. It may require a trade to be opened, not merely held.

## How an equity guard works

An equity guard is an Expert Advisor that watches the account and acts when a loss threshold is reached. The mechanics are simple.

1. At a defined moment, usually the start of the day by server time, it records a reference value such as balance or equity.
2. It calculates a floor, for example the reference minus a fixed amount or percentage.
3. On every price update, and often on a timer as well, it compares current equity with the floor.
4. When equity reaches or crosses the floor, it closes open positions and deletes pending orders.
5. It then stops managing for the rest of the period, or blocks further activity until the next reset, depending on its design.

Some guards also enforce an overall floor that matches a static or trailing maximum drawdown. Tools of this kind, including the account protector in our [products](/products/), are designed to manage positions you opened yourself rather than open trades on their own.

## Why a guard can still overshoot

A guard reacts to prices. It cannot act on a price that never trades, and it cannot act when it is not running. The result can be a final loss larger than the configured floor.

- **Gaps.** When the market opens after a weekend or a halt, the first price can be far from the last one. The guard sees the new price only after the loss has already happened.
- **Slippage.** A market close fills at the next available price, which during fast moves can be worse than the price that triggered the close.
- **Time to close many positions.** Each close is a separate request to the server. With many positions open, the last one closes noticeably later than the first.
- **Spread widening at rollover.** Around the daily rollover and in thin markets, spreads can widen sharply. On an equity-based rule, a wider spread lowers equity immediately, even with no change in the mid price.
- **Terminal offline.** If the terminal, computer or connection is down, nothing is monitored. See [VPS basics for MT5](/learn/vps-basics-for-mt5/).
- **Trading disabled.** If algorithmic trading is switched off in the terminal, the guard may detect the breach but be unable to close anything. See [common MT5 mistakes](/learn/common-mt5-mistakes/).

> A guard reduces the chance of breaching a limit. It does not make a breach impossible. Leave room for the failure cases above.

## Practical setup

### Set the floor with a buffer

Never set the guard's floor at the firm's exact limit. Set it above, so that slippage, spread and closing time are absorbed before the real limit is reached. How large the buffer should be depends on your position sizes, the instruments you trade, and how many positions you hold at once. More positions and more volatile instruments justify a larger buffer.

### Know your server time

The guard's day reset must match the firm's day reset. If the guard resets at local midnight and the firm resets at server midnight, the two will disagree about which losses belong to which day. Check the server time shown in Market Watch and compare it with the firm's stated reset time.

### Match the measurement

If the firm's rule is equity-based, the guard must measure equity. If the firm uses the higher of balance or equity at the start of the day, the guard's reference should do the same. A mismatch here is the most common reason a guard fires too late.

### Keep the terminal running

Run the guard on a machine that stays online through your trading hours and through any period in which you hold positions.

## Worked example

This is an illustration only. Your firm's rules will differ in the details.

**Assumptions:** a $100,000 evaluation account; a daily loss limit of 5% of the initial account size, measured on equity; the reference is the balance at the server-time day reset; the day resets at 00:00 server time.

1. At 00:00 server time the balance is $102,000. The reference is $102,000.
2. 5% of the initial account size is $5,000.
3. The firm's daily floor for equity is $102,000 − $5,000 = **$97,000**.
4. You choose a buffer of $1,000. The guard's floor is **$98,000**.
5. During the day you hold three positions. Equity falls to $98,000. The guard begins closing positions and deletes pending orders.
6. The closes fill with some slippage. Final equity is $97,700. The daily loss is $4,300, inside the firm's limit.

Now change one assumption. If the firm defined the limit as 5% of the balance at the start of the day, the allowance would be $5,100 and the firm's floor $96,900. If the firm measured against the higher of balance or equity at the reset, and equity at that moment was $103,000 because of an open winning position, the firm's floor would be $98,000, exactly where your guard sits. The buffer would be gone. This is why the definition matters as much as the percentage.

## Checklist

- Read the written rules for daily loss, maximum drawdown, consistency, news, weekend holding and automation.
- Confirm whether floating losses count toward each limit.
- Confirm whether maximum drawdown is static or trailing, what it trails from, and whether it locks.
- Write down the exact daily reset time and its time zone, including daylight saving changes.
- Confirm that Expert Advisors and trade managers are permitted on the account.
- Configure the guard to measure the same value the firm measures.
- Set the guard's floor above the firm's limit with a buffer sized for your positions.
- Run the guard on a machine that stays online, with algorithmic trading enabled.
- Test the guard on a demo account before relying on it. See [testing a trade manager in the Strategy Tester](/learn/test-a-trade-manager-in-the-strategy-tester/).
- Read the [risk disclaimer](/legal/risk-disclaimer/). A guard limits damage; it does not prevent losses.
