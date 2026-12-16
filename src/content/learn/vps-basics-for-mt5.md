---
title: "VPS basics for MT5"
description: "Why an Expert Advisor needs an always-on terminal, and how built-in virtual hosting compares with running your own Windows VPS."
published: 2026-12-15
level: beginner
order: 7
tags: [vps, mt5, setup, hosting]
---

An Expert Advisor runs inside the MetaTrader 5 terminal. When the terminal stops, the Expert Advisor stops. A trailing stop no longer trails, a break-even rule no longer moves the stop, and a daily loss guard no longer watches equity. Any position you hold stays open on the broker's server with whatever stop and target it had at that moment.

A virtual private server, or VPS, is a remote computer that stays on. Running the terminal there keeps your tools active while your own computer is closed, asleep or offline.

## Why the terminal must stay on

The forex market trades around the clock from the weekly open to the weekly close, roughly 24 hours a day, five days a week. Other instruments have their own sessions. If you hold a position overnight, your trade management needs to run overnight.

A home computer is a poor host for this:

- it sleeps, hibernates or installs updates on its own schedule
- home internet connections drop
- power cuts happen
- laptops get closed and carried around

A VPS removes most of these problems. It does not remove all of them, as the sections below explain.

## Latency basics

Latency is the time a message takes to travel between the terminal and the broker's trade server. Lower latency means requests reach the server sooner.

The terminal shows the current connection in the bottom-right corner of the status bar, including the round-trip time to the server in milliseconds. Click that area to see the list of available access points and their ping times. The terminal normally picks the best access point on its own.

For a trade manager, latency matters less than people often assume. Trailing stops, break-even moves and partial closes are not usually decisions that depend on single milliseconds. What matters more is that the terminal is running at all. Still, a server close to the broker's trade server reduces delay on every request, which helps most when many positions must be closed quickly.

## Option 1: MetaQuotes built-in virtual hosting

MetaTrader 5 includes a virtual hosting service that you rent from inside the terminal. It runs a copy of your terminal environment on a server chosen for low latency to your broker.

### How it works in general

- You rent it for a specific trading account from the terminal, usually from the account's context menu in the Navigator.
- The terminal suggests a hosting location close to your broker's server.
- You then **migrate** your environment. Migration copies the open charts, attached Expert Advisors and indicators, their input settings, and relevant terminal options to the virtual server.
- After migration, the hosted environment trades for that account. You can check its status and logs from the local terminal.

Migration is a snapshot. If you change inputs, add charts or attach a new Expert Advisor in your local terminal, those changes do not reach the virtual server until you migrate again.

The hosted environment has restrictions compared with a full computer. Some features that a local terminal supports may be limited there. Check the current MQL5 documentation for virtual hosting before relying on a feature such as external web requests or DLL calls.

### The duplicate problem

> After migrating, do not leave the same Expert Advisors running on the same account in your local terminal. Both copies would act on the same positions. Two trailing stops may fight each other, a partial close may run twice, and a loss guard may send duplicate close requests.

A simple habit helps: after a successful migration, switch off algorithmic trading in the local terminal, or close the local charts that carry those Expert Advisors.

## Option 2: a self-managed Windows VPS

The alternative is to rent a general-purpose Windows server and install MetaTrader 5 on it yourself. You connect with Remote Desktop (RDP) and use it like any Windows computer.

This gives full control. It also makes you responsible for keeping it running.

### Windows updates and reboots

Windows installs updates and may restart to complete them. After a restart, nothing runs unless you have arranged for it.

- Set the active hours or update schedule so restarts happen outside your trading hours, ideally at the weekend.
- Check the server after any update cycle.

### Auto-start the terminal

Place a shortcut to the terminal in the Windows Startup folder for your user account. You can open that folder by typing `shell:startup` in the Run dialog (<kbd>Win</kbd> + <kbd>R</kbd>). When the user signs in, the terminal starts.

When MetaTrader 5 starts, it normally reopens the charts and Expert Advisors that were on screen when it last closed cleanly, and reconnects to the last account if the password was saved. Confirm this on your own setup by restarting the server once and checking.

### Auto-login

A Startup-folder shortcut only runs after a user signs in. After a reboot, a server may sit at the sign-in screen. Windows can be configured to sign in a user automatically. This is a convenience with a security cost: anyone who can reach the console can use the account. Weigh it, and protect the server in other ways if you use it.

### Disconnecting from RDP

Close the Remote Desktop window with the disconnect action, not by signing out. Signing out ends the session and closes the terminal. Disconnecting leaves it running.

## Sizing

Exact requirements depend on what you run, so this is described qualitatively.

- **Memory** is usually the first limit. Each terminal uses more memory as you add charts, symbols in Market Watch, and history depth.
- **Several terminals** on one server multiply memory use. Plan for each one separately.
- **CPU** matters when many charts update quickly or when you run optimisations. A trade manager on a handful of charts is light.
- **Disk** holds tick and bar history, logs and the operating system. History can grow over time.

Leave headroom. A server that runs near its memory limit becomes slow and may stop processing price updates promptly. Remove unused charts and symbols from Market Watch to reduce load.

## Security basics

A VPS that holds trading credentials is a target. Basic measures:

- use a long, unique password for the Windows account
- keep Windows updated, within your planned schedule
- restrict who can connect over RDP where your provider allows it
- do not install unrelated software on the trading server
- do not save trading passwords on shared or public computers you use to connect
- use an investor (read-only) password when you only need to view an account

For built-in virtual hosting, the server is managed for you. Your trading account password is still the key, so protect it.

## Time zones

Three clocks are involved, and they rarely agree:

| Clock | What it is | Where you see it |
|---|---|---|
| Server time | The broker's trade server clock | Market Watch, chart time axis |
| VPS local time | The Windows clock on the server | Windows taskbar |
| Your local time | Where you are | Your own devices |

Trading sessions, daily resets and most rules in Expert Advisors refer to server time. Do not set the VPS clock to match the broker in the hope of simplifying things; configure your tools in server time instead. Where a tool offers a time input, check which clock it uses.

## What happens on reboot

Expect the following after an unplanned restart of a self-managed server:

1. Windows starts. With auto-login configured, the user signs in. Without it, the server waits.
2. The terminal starts from the Startup folder, if you placed a shortcut there.
3. The terminal connects to the last account if the password was saved.
4. Charts and Expert Advisors reload from the last saved state.
5. Each Expert Advisor initialises again. Whether it recovers its state, such as which positions it was managing, depends on its design.

Between the restart and step 5, nothing is managed. Positions still have whatever stop loss and take profit they had on the server. This is one reason to keep a protective stop on the server for every position rather than relying only on an Expert Advisor.

## Monitoring

You need to know when something stops working.

- Install the MetaTrader 5 mobile app and find its **MetaQuotes ID** in the app's settings.
- In the desktop or VPS terminal, open **Tools → Options → Notifications**, enable push notifications and enter that ID.
- Expert Advisors that support notifications can then send alerts to your phone.
- Check the **Journal** and **Experts** tabs in the terminal's Toolbox for errors. For built-in hosting, the hosted environment's logs are available from the local terminal.

A daily look at the server, even a brief one, catches most problems before they cost anything.

## Checklist

- Decide between built-in virtual hosting and a self-managed Windows VPS.
- Check the ping to your broker in the terminal's status bar.
- With built-in hosting, migrate again after every local change.
- Never run the same Expert Advisors on the same account locally and on a server at once.
- On a self-managed VPS, set up auto-start, plan update restarts, and disconnect from RDP instead of signing out.
- Size for memory first and leave headroom.
- Configure all time-based settings in server time.
- Set a protective stop on the server for every position.
- Enable push notifications with your MetaQuotes ID.
- If something goes wrong, see [common MT5 mistakes](/learn/common-mt5-mistakes/).
