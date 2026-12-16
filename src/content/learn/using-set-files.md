---
title: "Using set files"
description: "What an MT5 .set file contains, how to save and load one, the Strategy Tester format, and how to keep and share settings safely."
published: 2026-12-15
level: beginner
order: 5
tags: [set-files, settings, inputs]
---

An Expert Advisor's behaviour is controlled by its inputs: distances, percentages, switches, colours. A `.set` file stores a complete set of those input values in a file. You can load it later, on another chart, on another terminal, or after an update, and get exactly the same configuration.

If you change an EA's settings more than once, set files save time and prevent mistakes.

## What a set file is

A `.set` file is a plain text file. Each line holds one input and its value, in the form `name=value`. The name is the input's internal name in the program, which is not always the same as the label shown in the Inputs tab.

A simplified example:

```
; saved settings
InpTrailStart=200
InpTrailDistance=150
InpTrailStep=50
InpBreakEvenEnabled=true
InpBreakEvenOffset=10
InpMagicFilter=0
```

Some notes on the format:

- Lines starting with a semicolon are comments.
- Booleans are stored as `true` or `false`.
- Drop-down inputs (enumerations) are usually stored as numbers, not as the text you see in the list.
- Only inputs are stored. The set file contains no code.

MetaTrader 5 may save set files in a Unicode text encoding. If you edit one in a text editor, keep the file's existing encoding when you save, or the terminal may not read it correctly.

## Saving and loading from the Inputs tab

When you attach an EA to a chart, or open its properties on a chart where it is already running, the **Inputs** tab shows its settings. Below the list are **Load** and **Save** buttons.

### Saving

1. Set every input to the value you want.
2. Click **Save**.
3. Choose a descriptive file name and confirm.

### Loading

1. Open the EA's properties.
2. Go to the **Inputs** tab.
3. Click **Load** and select the file.
4. Check the values in the list, then click **OK**.

Loading fills in the values. Nothing changes on the chart until you confirm with OK.

## Where set files are stored

The default folder is `MQL5/Presets` inside the terminal's data folder. Open it from the terminal with **File → Open Data Folder**.

The Strategy Tester keeps its own saved settings in a separate location within `MQL5/Profiles`. If you cannot find a file you saved from the tester, look there.

You can save and load from any folder, but keeping all sets in `MQL5/Presets` makes them easier to find and back up. Subfolders are fine.

## The Strategy Tester format

Set files saved from the Strategy Tester's Inputs tab contain extra information for optimisation. Each line looks like this:

```
InpTrailDistance=150||100||10||300||Y
```

The fields, separated by `||`, are:

| Position | Meaning |
|---|---|
| `150` | The current value |
| `100` | Optimisation start value |
| `10` | Optimisation step |
| `300` | Optimisation stop value |
| `Y` or `N` | Whether this input is optimised |

With `Y`, the tester tries values from 100 to 300 in steps of 10. With `N`, the input stays at the current value and the other three fields are ignored.

You can load a tester-format file on a chart. The terminal uses the current value and ignores the optimisation fields. The reverse also works: a chart-saved file can be loaded into the tester, after which you set the optimisation ranges there.

For more on testing a trade manager, see [Test a trade manager in the Strategy Tester](/learn/test-a-trade-manager-in-the-strategy-tester/).

> A set file with good results in an optimisation is not evidence that those values will behave the same in the future. Optimised settings can fit the past closely and generalise poorly. Treat them as a starting point to test further, not a recommendation.

## When inputs change between versions

A set file stores values by input name. When an EA is updated, its inputs may change.

- **Added inputs.** Not in the old file. They keep the value already shown in the dialog, typically the new default.
- **Removed inputs.** Present in the file but no longer in the EA. They are ignored.
- **Renamed inputs.** Treated as one removed and one added. The old value is not carried over.
- **Changed meaning or units.** The value loads, but it may no longer mean the same thing. An input that changed from pips to points, for example, would be off by a factor of ten.

After an update:

1. Read the vendor's change notes.
2. Load your set file.
3. Check every input against what you expect, especially any that were mentioned in the change notes.
4. Save a new set file, with a name that includes the EA version.

> Never assume an old set file is correct for a new version. Load it, then check it.

## Naming and organising

A good file name tells you what the set is for without opening it. A useful pattern combines the tool, the symbol or group, the purpose, and the version:

```
trade-manager_EURUSD_tight_v1.2.set
trade-manager_indices_wide_v1.2.set
account-guard_funded-account_v2.0.set
```

### Per-broker and per-symbol sets

Settings that work on one symbol can be wrong on another.

- **Point size differs.** 50 points on a five-decimal forex pair is 5 pips. On an index or a metal it can mean something completely different.
- **Spread and stop level differ** between symbols and between brokers.
- **Volume rules differ.** Minimum volume and volume step affect partial closes. See [Partial closes in MT5](/learn/partial-closes-in-mt5/).
- **Contract size and tick value differ**, which changes any setting expressed in money.

Keep separate sets for symbols or symbol groups that behave differently, and for different brokers if their conditions differ.

## Keeping a changelog

Settings change over time. Without a record, it is hard to know which configuration produced which results.

A simple changelog is enough. Keep a text file next to your sets, or a comment at the top of each set file:

```
; 2026-12-15  v1.2  trail distance 150 -> 120 after testing on EURUSD M15
; 2026-11-02  v1.1  break-even offset 5 -> 10 to cover commission
```

Record what changed, when, and why. If you trade more than one account, note which account uses which set. This also makes it easy to roll back.

Back up the `MQL5/Presets` folder along with your other trading records. A set file is small and easy to lose.

## Sharing set files safely

Because a set file is plain text, it can contain anything an EA accepts as an input. Before sharing one, open it in a text editor and read every line.

Remove or blank out:

- Account numbers.
- License keys or activation codes.
- Email addresses or names.
- Any other identifier or password-like value.

> Some tools accept a license key as an input. If you save a set file with it filled in, the key is in the file. Anyone you send it to can read it.

When you receive a set file from someone else:

- Read it before loading it. It is text, so this takes a minute.
- Check that it was made for the same EA and a compatible version.
- Check that it suits your symbol, broker and account size.
- Test it on a demo account or in the Strategy Tester before using it on a live account.

## Summary

- A `.set` file is a text file of `name=value` lines holding an EA's input values.
- Use the **Save** and **Load** buttons on the Inputs tab. The default folder is `MQL5/Presets`.
- Tester-format lines add optimisation start, step, stop and a Y/N flag, separated by `||`.
- After an EA update, load the old set, check every input, and save a new versioned file.
- Keep separate sets per symbol group and per broker where conditions differ.
- Keep a changelog of what changed and why.
- Never share a set file that contains account numbers, license keys or personal details.
