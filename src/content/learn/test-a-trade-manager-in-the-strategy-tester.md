---
title: "Test a trade manager in the Strategy Tester"
description: "How to set up the MT5 Strategy Tester for a trade manager, choose a tick-based model, and read the report to verify behaviour."
published: 2026-12-15
level: advanced
order: 10
tags: [strategy-tester, testing, mt5]
---

The Strategy Tester in MetaTrader 5 replays historical prices and runs an Expert Advisor against them. Most guides treat it as a way to measure a strategy's profit. For a trade manager, that is the wrong question. A trade manager does not decide entries. The tester's job here is to show whether the tool does what its settings say: whether the stop trails by the right distance, whether break-even triggers at the right point, whether a partial close takes the right volume, whether a loss guard closes everything at the floor.

## Opening the tester

Open it from **View → Strategy Tester**, or press <kbd>Ctrl</kbd> + <kbd>R</kbd>. The tester panel opens at the bottom of the terminal with several tabs. Setup happens on the **Settings** tab.

## Settings

### Expert, symbol and timeframe

- **Expert.** Choose the Expert Advisor from the list. It must already be installed. See [installing an Expert Advisor in MT5](/learn/install-an-expert-advisor-in-mt5/).
- **Symbol.** Choose the instrument. Use the exact name your broker uses, including any suffix.
- **Timeframe.** For a trade manager, the timeframe usually matters less than the modelling mode, because management logic tends to react to ticks rather than bar closes. Use the timeframe the tool expects, if its documentation says.

### Dates

Choose a date range. For behaviour testing, pick periods that contain the conditions you want to see: a strong trend for a trailing stop, a sharp reversal for break-even, a fast drop for a loss guard. Short, targeted ranges are easier to inspect than long ones.

The **Forward** option splits the range into a back period and a forward period. It is mostly useful for optimisation and rarely needed here.

### Modelling modes

The modelling mode decides how prices inside each bar are reproduced.

| Mode | What it does | Suitable for a trade manager |
|---|---|---|
| Every tick based on real ticks | Replays the broker's recorded tick history | Yes, preferred |
| Every tick | Generates ticks from minute bars using an algorithm | Yes, if real ticks are unavailable |
| 1 minute OHLC | Uses only the open, high, low and close of each minute bar | Limited; misses movement within each minute |
| Open prices only | Runs only at the open of each bar | No |
| Math calculations | Runs without any market data | No |

Trade managers react to price movement as it happens. A trailing stop that moves every few points needs every tick to behave as it would on a live chart. In "Open prices only" mode, the manager would see one price per bar and its stops would jump in steps that never happen live. "Math calculations" provides no prices at all.

Use **Every tick based on real ticks** where the broker supplies tick history for the period. It is slower, but it is the closest to live conditions the tester offers.

### Deposit, leverage and delays

- **Deposit.** Set a starting balance similar to the account you plan to use. Percentage-based settings, such as a daily loss limit in percent, behave differently on different balances.
- **Leverage.** Set it to match your account. It affects margin, and therefore whether test positions can be opened at all.
- **Delays.** The tester can simulate execution delay. The default of zero latency is ideal execution. A random or fixed delay is more realistic and shows whether the tool copes with requests that are not filled instantly.

### Visual mode

Enable **Visual mode** to watch the test on a chart. You see positions, stops and any on-chart displays move in real time, and you can control the replay speed. For a trade manager, visual mode is often the most useful part of testing: you can watch a stop trail, pause, and check the distance by eye.

## A trade manager needs positions to manage

This is the main practical difficulty. The tester runs one Expert Advisor on a test account that starts with no positions. A trade manager does not open positions. Left alone, it will run through the whole period and do nothing.

There are two common approaches.

### A vendor-provided test mode

Some trade management tools include a mode that only works inside the tester. When enabled, the tool opens sample positions itself, at fixed intervals or according to simple rules, so that its management logic has something to work on. In live trading the mode is inactive. If a tool offers this, its documentation will explain the inputs. The sample entries are arbitrary by design; their purpose is to create positions, not to make money.

### A test harness

A harness is a small Expert Advisor that opens positions on a schedule and then calls the management logic you want to test. This requires access to the management code, or a version of it compiled for this purpose. It is the approach most developers use when building such tools.

Neither approach tests your own entries. They test how the tool manages a position once it exists. For behaviour that depends on how you trade, the final check is on a demo account with positions you open yourself.

## Reading the report

After the test, the **Backtest** tab shows a report. Many of its figures describe the sample entries rather than the manager, so read them with care.

### Data quality

| Field | What it tells you |
|---|---|
| History quality | How complete the price data was. Low quality means gaps in the data, and results you should not trust |
| Bars | Number of bars processed |
| Ticks | Number of ticks processed. Very low tick counts for the period suggest a coarse modelling mode |

Check these first. If the data was poor, nothing else in the report matters.

### Profit figures

| Field | Meaning |
|---|---|
| Total net profit | Gross profit plus gross loss |
| Gross profit | Sum of all winning trades |
| Gross loss | Sum of all losing trades |
| Profit factor | Gross profit divided by the absolute value of gross loss |
| Expected payoff | Average result per trade |
| Recovery factor | Net profit divided by maximal drawdown |
| Sharpe ratio | Return relative to the variability of returns |

For a trade manager tested with arbitrary sample entries, these numbers say very little. Comparing two runs with the same entries and different management settings can be informative. A single run's profit cannot be.

### Drawdown

The report gives drawdown twice: once for balance and once for equity. Each has three forms.

- **Absolute** is how far the account fell below the initial deposit.
- **Maximal** is the largest fall from a peak to a following trough, in money and percent.
- **Relative** is the largest fall from a peak, in percent, with the money amount alongside.

For a loss guard, equity drawdown is the figure to check. If the guard is set to close everything at a 3% daily loss and the equity drawdown shows more, find out why. Overshoot from gaps or delays is expected. Overshoot during calm prices is a configuration or logic problem.

### Trade counts

- **Total trades** and **total deals** show how much activity occurred. A partial close adds deals.
- **Consecutive wins** and **consecutive losses** show the longest runs.

### What to check for a trade manager

Instead of profit, look for behaviour:

- open the **Graph** and the trade list, and match each stop modification to the setting that should have caused it
- confirm that partial closes took the expected volume, rounded to the volume step
- confirm that break-even moved the stop to the expected level, including any offset
- confirm that the loss guard closed all positions and deleted pending orders when its floor was reached
- check the **Journal** for rejected requests, such as invalid stops (code 10016)

## Limits of backtests

- **History is not the future.** A test shows how the tool behaved on past prices, nothing more.
- **Spreads and fills are modelled.** Even with real ticks, slippage, requotes and spread spikes are not reproduced exactly.
- **Delays are simulated.** Live latency varies and cannot be fully reproduced.
- **Stop and freeze levels may differ.** The tester uses the symbol's current settings, which may not match the past.
- **The terminal never goes offline.** The tester does not simulate a disconnected terminal, a restart, or a VPS reboot.

## Summary

- Open the tester with <kbd>Ctrl</kbd> + <kbd>R</kbd> or **View → Strategy Tester**.
- Use **Every tick based on real ticks**, or **Every tick** if real ticks are unavailable.
- Match deposit and leverage to your account, and try a non-zero delay.
- Use visual mode to watch the tool work.
- Give the manager positions through a vendor test mode or a test harness.
- Check history quality before anything else in the report.
- Judge a trade manager by whether it behaves as configured, not by profit.
- Finish with a demo account and your own trades. Then read the [risk disclaimer](/legal/risk-disclaimer/).
