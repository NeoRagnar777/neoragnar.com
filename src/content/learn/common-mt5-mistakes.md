---
title: "Common MT5 mistakes and how to fix them"
description: "A troubleshooting guide to the errors and setup mistakes that stop Expert Advisors from working in MetaTrader 5."
published: 2026-12-15
level: beginner
order: 8
tags: [troubleshooting, mt5, errors]
---

Most problems with Expert Advisors in MetaTrader 5 come from a short list of causes. The terminal usually reports them. The difficulty is knowing where to look and what the message means.

## Where to look first

Open the Toolbox with <kbd>Ctrl</kbd> + <kbd>T</kbd>. Two tabs matter:

- **Experts** shows messages printed by Expert Advisors, including errors they report.
- **Journal** shows terminal events: connections, trade requests, rejections, and the reason for each rejection.

When a trade request fails, the server returns a code. Expert Advisors often print this code. The table below maps the common codes and symptoms to their likely causes.

## Troubleshooting table

| Symptom or message | Likely cause | Fix |
|---|---|---|
| "Autotrading disabled by client", code 10027 (`TRADE_RETCODE_CLIENT_DISABLES_AT`) | Algorithmic trading is switched off in the terminal, or not allowed for this Expert Advisor | Enable the **Algo Trading** button on the toolbar. In the Expert Advisor's properties, on the **Common** tab, allow algorithmic trading |
| Code 10016, invalid stops | The stop loss or take profit is too close to the current price, or a modification is attempted inside the freeze zone | Check the symbol's stop level and freeze level in its specification. Keep stops further away than the stop level |
| Code 10014, invalid volume | The lot size is below the minimum, above the maximum, or not a multiple of the volume step | Check minimum volume, maximum volume and volume step in the specification. Round to the step |
| Code 10018, market closed | The symbol is outside its trading session | Check the session times in the specification. Wait for the session to open |
| Code 10019, no money | Not enough free margin for the request | Reduce the volume or free up margin |
| Code 10030, unsupported filling mode | The request uses an order filling type the symbol does not support | Use a filling mode the symbol allows. The specification lists the permitted modes |
| Code 10017, trade disabled | Trading is disabled for this symbol, or the account is read-only | Check the symbol's trade mode. Make sure you logged in with the trading password, not the investor password |
| Error 4014 when calling `WebRequest` | The URL is not on the allowed list | Open **Tools → Options → Expert Advisors**, enable "Allow WebRequest for listed URL", and add the exact URL |
| Expert Advisor shows on the chart but does nothing | Algo trading off, wrong symbol name, or the Expert Advisor is waiting for a condition | Check the Experts and Journal tabs. Confirm the button and the symbol |
| Actions happen twice | The same Expert Advisor runs in two places on the same account | Remove the duplicate. See below |

## Algo trading disabled

There are two switches, and both must be on.

1. The **Algo Trading** button on the main toolbar. When it is off, no Expert Advisor in the terminal can send trade requests.
2. The per-Expert setting. Open the Expert Advisor's properties (press <kbd>F7</kbd> on the chart), go to the **Common** tab and check that algorithmic trading is allowed.

The terminal may also disable algorithmic trading on its own in some situations, for example when you switch accounts, depending on your settings in **Tools → Options → Expert Advisors**. Check the button after any account change.

> A trade manager that cannot trade still runs. It may detect that a stop should move, or that a loss limit was reached, and be unable to act. Check the button every time you start the terminal.

## Stop level and freeze level

Every symbol has two distance rules, shown in the symbol's specification:

- **Stop level** is the minimum distance, in points, between the current price and a new stop loss or take profit.
- **Freeze level** is the distance within which an existing order or position's stops cannot be modified.

A trailing stop that tries to sit closer than the stop level will be rejected with 10016. Some brokers set these to zero, others do not, and the values can change during news or at rollover. A well-built trade manager checks these values before sending a request.

## Symbol suffixes

The same instrument can have different names at different brokers, or even on different account types at the same broker: `EURUSD`, `EURUSD.m`, `EURUSDpro`, `EURUSD_i`. An Expert Advisor or set file that refers to `EURUSD` will not find `EURUSD.m`.

- Check the exact symbol name in Market Watch.
- Attach the Expert Advisor to the chart of the symbol you want to manage.
- If a tool asks for a symbol name in its inputs, type the full name including the suffix.

## Netting and hedging accounts

MetaTrader 5 accounts use one of two position accounting systems.

| | Netting | Hedging |
|---|---|---|
| Positions per symbol | One | Many |
| A buy on an existing sell | Reduces or reverses the position | Opens a new, separate position |
| Partial close | Done by an opposite deal | Closes part of a specific position |

Tools designed for one system may behave unexpectedly on the other. A trade manager that tracks individual positions by ticket works differently when all trades on a symbol merge into one position. Check your account type in the terminal (it is shown in the account details and in the Journal on login) and check that your tool supports it.

## Running the same Expert Advisor twice

If two copies of the same trade manager watch the same account, both act. Common ways this happens:

- the Expert Advisor is attached to two charts of the same symbol
- two terminals are logged in to the same account, each with the Expert Advisor attached
- the terminal was migrated to virtual hosting, and the local copy was left running

Results include stops that jump back and forth, partial closes that happen twice, and duplicate close requests. Use one copy per account unless the tool's documentation explicitly supports more. See [VPS basics for MT5](/learn/vps-basics-for-mt5/).

## Server time assumptions

The broker's server time is shown in Market Watch and on the chart's time axis. It is often not your local time and not UTC. Any time-based input, such as a session filter or a daily reset, is usually interpreted in server time. Check the tool's documentation for which clock it uses, and convert your intended times before entering them.

Daylight saving changes can shift the offset between server time and your local time twice a year.

## Inputs reset when re-attaching

If you remove an Expert Advisor from a chart and attach it again from the Navigator, its inputs may not be the ones you used last time. Do not rely on the terminal to remember them.

- Save your configuration as a set file with the **Save** button on the **Inputs** tab.
- Load it with **Load** after attaching.

See [using set files](/learn/using-set-files/).

## Terminal updates and restarts

MetaTrader 5 updates itself. An update may require a restart of the terminal. After a restart, charts and Expert Advisors normally reload from the last saved state, but check:

- that the terminal reconnected to the right account
- that the Algo Trading button is still on
- that each Expert Advisor shows as active on its chart
- the Experts tab for initialisation errors

## Closed chart or changed profile

An Expert Advisor lives on a chart. Closing the chart removes it. Switching to a different profile replaces the open charts with the charts of that profile, and with them the Expert Advisors.

Keep the charts that carry your tools in a dedicated profile, and avoid closing them during a trading session.

## Wrong account

The terminal can hold logins for many accounts. It is easy to test settings on a demo account and then find they are attached on the live account, or the reverse.

- Check the account number and server in the Navigator before attaching anything.
- Look at the account type label in the terminal's title bar and Navigator.
- Keep demo and live accounts in separate terminal installations if you switch between them often.

## Installation problems

If the Expert Advisor does not appear in the Navigator at all, it is usually in the wrong folder, or the terminal has not refreshed the list. See [installing an Expert Advisor in MT5](/learn/install-an-expert-advisor-in-mt5/).

## Summary

- Read the Experts and Journal tabs first. The return code usually names the problem.
- Keep the Algo Trading button on and allow algorithmic trading for each Expert Advisor.
- Respect the symbol's stop level, freeze level, volume rules, sessions and filling modes.
- Use the exact symbol name, including any suffix.
- Know whether your account is netting or hedging.
- Run one copy of each trade manager per account.
- Enter time-based settings in server time.
- Save inputs in set files instead of relying on the terminal to remember them.
- After any restart or update, confirm the account, the Algo Trading button and each chart.
