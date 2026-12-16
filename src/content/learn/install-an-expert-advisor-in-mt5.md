---
title: "How to install an Expert Advisor or utility in MetaTrader 5"
description: "Where EA files go in MT5, how to attach one to a chart, which permissions it needs, and how to check that it actually loaded."
published: 2026-12-15
level: beginner
order: 1
tags: [mt5, installation, expert-advisors, setup]
---

An Expert Advisor (EA) is a program that runs inside the MetaTrader 5 terminal and is attached to a chart. Some EAs open trades. Others, often called utilities or trade managers, only watch and modify positions you opened yourself. The installation steps are the same for both.

This guide covers the file types, where the files go, how to attach and configure an EA, the permissions it needs, and how to confirm it is running.

## The two file types: .ex5 and .mq5

You will usually receive one of two file types.

| Extension | What it is | What you do with it |
|---|---|---|
| `.ex5` | Compiled program, ready to run | Copy it into the Experts folder |
| `.mq5` | Source code in the MQL5 language | Open in MetaEditor and compile it (<kbd>F7</kbd>), which produces an `.ex5` |

Commercial tools are normally delivered as `.ex5` only, because the source code is not shared. You cannot read or edit an `.ex5` file, and you do not need to. If you receive an `.mq5` file, compiling it in MetaEditor creates the `.ex5` next to it. Compile errors appear in the Errors tab at the bottom of MetaEditor.

An `.ex5` file compiled for MetaTrader 5 will not run in MetaTrader 4, and the reverse is also true.

## Find the data folder

MetaTrader 5 keeps programs, logs and settings in a data folder that is separate from the installation folder. The reliable way to find it is from inside the terminal:

1. Open the terminal.
2. Choose **File → Open Data Folder**.
3. In the window that opens, go to `MQL5`, then `Experts`.

Copy the `.ex5` file into `MQL5/Experts`. You may create a subfolder, for example `MQL5/Experts/Trade tools/`, to keep things organised. The terminal shows subfolders as folders in the Navigator.

> If you have more than one MetaTrader 5 installation, each has its own data folder. Always open the data folder from the terminal you intend to use. Copying the file into another installation's folder is a common reason an EA "does not appear".

Some tools also ship include files, libraries or presets. Follow the vendor's instructions for those. Typical locations are `MQL5/Include`, `MQL5/Libraries` and `MQL5/Presets`.

## Make the terminal see the new file

The Navigator panel (<kbd>Ctrl</kbd>+<kbd>N</kbd>) lists installed programs under **Expert Advisors**. A newly copied file does not always appear immediately.

- Right-click anywhere in the Navigator and choose **Refresh**.
- If it still does not appear, close and reopen the terminal.

If the file is still missing, check that it is an `.ex5` (not a `.zip` or a renamed download) and that it is in the `Experts` folder of the correct data folder.

## Attach the EA to a chart

Open a chart for the symbol you want the EA to run on. Then do one of the following:

- Drag the EA from the Navigator onto the chart.
- Double-click the EA in the Navigator. It attaches to the active chart.
- Right-click the EA in the Navigator and choose the attach option.

A properties window opens. The tabs you will see depend on your terminal build, but two matter most.

### The Common tab

- **Allow Algo Trading.** This lets the EA send trade requests. A trade manager needs it, because modifying a stop loss or closing part of a position is a trade request. Without it the EA may load and draw on the chart but cannot change anything.
- **Allow DLL imports.** Depending on your build, this option may be on the Common tab or on a separate Dependencies tab. A DLL is external Windows code that runs with the same rights as the terminal. Enable it only if the vendor states that the tool requires it, and only if you trust the vendor. Most utilities do not need it.

### The Inputs tab

This tab lists the EA's settings: distances, percentages, colours, on/off switches. Review every value before you click OK. Defaults are a starting point, not a recommendation for your account. The **Load** and **Save** buttons on this tab work with `.set` files, covered in [Using set files](/learn/using-set-files/).

Click **OK** to start the EA.

## One EA per chart

Each chart can run one EA at a time. If you attach a second EA to a chart that already has one, the terminal replaces the first. To run two EAs, open two charts. They can be charts of the same symbol.

A trade manager typically runs on a single chart. Depending on its settings, it may manage only positions on that chart's symbol, or positions on every symbol in the account. Read the input descriptions carefully. Running two managers that both modify the same positions can cause them to fight over the stop loss.

## Algo trading permissions

Three separate switches control whether an EA can trade. All three must allow it.

### The Algo Trading button

The main toolbar has an **Algo Trading** button. When it is off, no EA in the terminal can send trade requests, regardless of chart settings. This is a quick global stop.

### The chart indicator

When an EA is attached, its name appears in the top-right corner of the chart with a small icon beside it. The icon's appearance changes when algo trading is not active for that EA, either because the toolbar button is off or because Allow Algo Trading is unchecked in the EA's properties. If the EA is not doing anything, look at this corner first.

### Tools → Options → Expert Advisors

Open **Tools → Options** and select the **Expert Advisors** tab. The relevant options are:

- **Allow algorithmic trading.** The terminal-wide permission. It is linked to the toolbar button.
- **Disable algorithmic trading when the account has been changed**, and similar options for profile changes. When checked, switching accounts or profiles turns algo trading off. This is a safety feature. If you use it, remember to turn algo trading back on after switching.
- **Allow DLL imports.** The terminal-wide default for DLLs. Leave it off unless you need it.
- **Allow WebRequest for listed URL.** EAs can only make web requests to addresses listed here.

### WebRequest and license checks

Many commercial tools verify their license over the internet using the MQL5 `WebRequest` function. MetaTrader 5 blocks this unless the exact address is in the allowed list.

1. Tick **Allow WebRequest for listed URL**.
2. Add the address the vendor gives you, exactly as written, including `https://`.
3. Click OK and re-attach the EA if needed.

If the address is missing, the request fails and the Experts tab usually shows error 4014, which means the function is not allowed. The tool will then behave as the vendor describes for an unverified license, which often means it does nothing.

## Check that it loaded

Open the Toolbox (<kbd>Ctrl</kbd>+<kbd>T</kbd>) and look at two tabs.

- **Experts.** Messages from the EA itself: initialisation, warnings, errors, and anything the program prints. A successful load usually shows a line with the EA name and "loaded successfully".
- **Journal.** Messages from the terminal: connection events, trade request results, and load problems.

Common messages to look for:

| Symptom | Likely cause |
|---|---|
| EA removed immediately after attaching | Initialisation failed. Read the line just before the removal in the Experts tab. |
| Error 4014 | WebRequest address not in the allowed list |
| "Algo trading is disabled" or similar | Toolbar button off, or Allow Algo Trading unchecked |
| Trade request rejected | Broker conditions, for example a stop too close to price |

## Updating to a new version

1. Remove the EA from all charts that use it, or close the terminal.
2. Replace the old `.ex5` in `MQL5/Experts` with the new file. Keep the same file name unless the vendor says otherwise.
3. Refresh the Navigator or restart the terminal.
4. Attach the EA again and open the Inputs tab.

New versions can add, rename or remove inputs, or change default values. Compare the inputs with your saved `.set` file before clicking OK. The terminal may reload an EA automatically when its file changes on disk, but removing and re-attaching makes the result predictable.

## Removing an EA

- To stop it on one chart, right-click the chart and use the Expert Advisors submenu to remove it, or close the chart.
- To uninstall it completely, remove it from all charts, then delete the `.ex5` from `MQL5/Experts` and refresh the Navigator.

Removing a trade manager does not close your positions. Any stop loss or take profit it already placed on the server stays in place. Anything it was doing locally in the terminal, such as trailing or hidden levels, stops.

## Operating system and uptime

MetaTrader 5 is a Windows application. MetaQuotes also provides packaged builds for macOS and Linux that run the Windows terminal through a compatibility layer. You can also run it under Wine yourself. These setups generally work, but you may see differences in fonts, file paths and performance, and some DLL-based tools may not work at all. Test before relying on them.

An EA runs only while the terminal is open and connected to the broker's server. If your computer sleeps, loses its connection or shuts down, the EA stops working until the terminal is running again. Stops already placed on the server remain. For continuous operation, see [VPS basics for MT5](/learn/vps-basics-for-mt5/).

## Checklist

- The file is an `.ex5` in `MQL5/Experts` of the terminal you are using.
- The Navigator has been refreshed and the EA is listed.
- The EA is attached to one chart, with Allow Algo Trading checked.
- DLL imports are off unless the vendor requires them and you trust the vendor.
- Inputs have been reviewed, not left on defaults by habit.
- The Algo Trading button is on and the chart icon shows algo trading as active.
- Any required WebRequest address is listed in Tools → Options → Expert Advisors.
- The Experts and Journal tabs show no load errors.
- The terminal will stay running and connected while you need the EA.
