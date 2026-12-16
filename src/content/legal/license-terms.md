---
title: "License Terms"
description: "The end-user license agreement for Neo Ragnar MT5 software: account binding, term, updates, license checks, restrictions and revocation."
updated: 2026-12-15
draft: true
order: 6
---

These license terms (also called an end-user license agreement, or EULA) set out how you may use Neo Ragnar software. They apply in addition to our [Terms of Sale](/legal/terms-of-sale/). By installing or using the software, you agree to them.

## Who the agreement is with

- The agreement is between you and **[OWNER: insert legal name and address of the licensor — the person or company that owns the software rights]**, which uses the brand name Neo Ragnar ("we", "us").
- If a merchant of record sold you the license, that provider handles the payment. These license terms remain an agreement between you and us. **[OWNER: confirm whether the merchant of record requires any wording here.]**

## What you receive

- We grant you a limited, non-exclusive, non-transferable, revocable license to install and use the software, under these terms and the plan you bought.
- The license is personal to you. You may not transfer it to anyone else unless your plan or a product page says so, or we agree in writing. **[OWNER: decide whether any plan allows transfer.]**
- You receive a license to use the software, not ownership of it. We keep all rights not expressly granted to you.
- The software is for your own trading accounts, or accounts you are authorised to manage. **[OWNER: decide whether account managers trading for clients are allowed, and on which plans.]**

## Binding to MT5 accounts

- Each license works only on the MetaTrader 5 (MT5) account numbers bound to it.
- Your plan sets the maximum number of live (real-money) accounts and demo accounts that can be bound at the same time. These limits are shown on the product page and in your order email.
- An account is bound the first time the software runs on it with your license key, if a free slot of the right type is available. You can also manage bound accounts at [/purchases/](/purchases/). **[OWNER: confirm with the developer that binding works this way.]**
- The software will not run on an account that is not bound to your license.

## Changing bound accounts

- You can remove a bound account and bind another one yourself at [/purchases/](/purchases/).
- Each plan allows a set number of self-service account changes in any rolling 365-day period, as stated on the plan.
- Once you reach the limit, contact us through the [support form](/support/). We will normally allow extra changes for genuine reasons, for example:
  - your broker closed or migrated your account;
  - your prop-firm or funded account was replaced, reset or passed to a new stage;
  - a technical problem caused a wrong binding.
- We may refuse extra changes if we reasonably believe they are being used to share a license. **[OWNER: confirm the support exceptions.]**

## How long the license lasts

- **Lifetime license.** The license has no end date. It continues for as long as the software is available and the license has not been revoked or terminated under these terms. "Lifetime" refers to the life of the product, not your life or ours. **[OWNER: confirm this definition.]**
- **Fixed-term license.** The license lasts for the number of days stated on the plan, starting on the purchase date. **[OWNER: confirm that the term starts at purchase, not at first activation.]**
- Licenses do not renew automatically. To continue after a fixed term ends, you buy a new license.
- When a fixed-term license ends, the software stops running on the bound accounts.

## Updates

- You can download updates while your license is valid, unless your plan states a set number of days of updates.
- If your plan has an update window, you can download updates released within that window. After it ends, you can keep using the last version you were entitled to, for as long as your license is valid. **[OWNER: confirm.]**
- We decide what goes into updates and when to release them. We may change, add or remove features.
- We may stop releasing updates for a product. See the [Terms of Sale](/legal/terms-of-sale/).

## License checks

- The software checks your license online over an encrypted connection (HTTPS) to our license server.
- For this to work, you must add our license server address to the list of allowed URLs in MT5 (Tools, Options, Expert Advisors, "Allow WebRequest for listed URL"). The exact address is shown in the installation instructions.
- The software checks the license when it starts and from time to time while it runs. **[OWNER: state how often, for example every few hours.]**
- **Offline grace period.** If the license server cannot be reached, the software keeps working for **[OWNER: insert grace period, for example 7 days]** after the last successful check. If it still cannot confirm the license after that, it stops managing positions until a check succeeds.
- **Offline license certificate.** You can download a signed license certificate from [/purchases/](/purchases/). It lets the software confirm your license without contacting our server, for the accounts and period stated in the certificate. **[OWNER: confirm how long a certificate is valid and how it is installed.]**
- If the license cannot be confirmed after the grace period, the software stops managing positions. Any protection it was providing, such as trailing, break-even or drawdown limits, will no longer be applied. **[OWNER: confirm with the developer exactly what the software does with open positions and existing stop-loss and take-profit levels when a license check fails, and describe it here.]** See the [Risk Disclaimer](/legal/risk-disclaimer/).

## Exactly what the software sends

During a license check, the software sends only:

- the license key;
- the MT5 account number;
- whether the account is live or demo;
- the broker server name;
- the product;
- the software version;
- a random one-time value (nonce), used to protect the check against replay.

The software sends nothing else. It does not send your balance, equity, positions, orders, trade history, name, password or other personal details. As with any internet connection, our server also sees the IP address the request comes from. See the [Privacy Policy](/legal/privacy/).

## What you may not do

You may not, and may not allow anyone else to:

- share, publish, sell, rent, lend or give away your license key or license certificate;
- resell, sublicense or redistribute the software, or offer it as part of a paid service, unless we agree in writing;
- remove, bypass, disable or interfere with the license check, the account binding, or any other protection;
- create or use a modified version of the software, or a tool that imitates our license server;
- decompile, disassemble or reverse engineer the software, except where the law expressly allows it and that right cannot be excluded by contract;
- remove copyright notices, trademarks or other notices from the software;
- use the software in a way that breaks the law, or your broker's or a prop firm's terms;
- deliberately overload or attack our license server, website or download server.

## Revocation and termination

- **Refunds and chargebacks.** If an order is fully refunded, or a payment is charged back or reversed, the license for that order is revoked straight away.
- **Abuse.** We may suspend or revoke a license if we reasonably believe you have broken these terms, for example by sharing your key or trying to bypass the license check. Where it is reasonable to do so, we will tell you first and give you a chance to explain. **[OWNER: confirm the notice process.]**
- **Ending the license yourself.** You may stop using the software and delete it at any time. This does not by itself entitle you to a refund. See the [Refund Policy](/legal/refund-policy/).
- **When a license ends.** You must stop using the software and delete all copies. The software will stop running on your bound accounts.
- Sections that by their nature should continue after the license ends continue to apply, including the restrictions, no warranty and limitation of liability.

## If the license server is discontinued

- If we decide to permanently shut down the license server for a product, we will give at least **[OWNER: insert notice period, for example 90 days]** notice to holders of valid licenses, by email and on the website.
- Before the shutdown, we will provide holders of valid licenses with either an offline-only build of the software that does not need the license server, or a long-term offline license certificate, so that the software can keep working on their bound accounts.
- **[OWNER: confirm this commitment. It applies to lifetime licenses and to fixed-term licenses for the rest of their term.]**
- After that, we may not be able to provide updates, support or account changes.

## No warranty

- The software is provided "as is" and "as available".
- To the extent the law allows, we make no promise that the software will be free of errors, work without interruption, work with every broker, account type or MT5 build, or meet your needs.
- We make no promise about any trading result. The software manages trades you open and does not make trading decisions. See the [Risk Disclaimer](/legal/risk-disclaimer/).
- If you are a consumer, you may have legal rights that require digital content to be as described, fit for purpose and of satisfactory quality. Nothing in these terms affects those rights.

## Limitation of liability

- To the extent the law allows, we are not liable for trading losses, lost profits, lost data, loss of a funded or evaluation account, or any indirect or consequential loss arising from the use of, or inability to use, the software.
- To the extent the law allows, our total liability to you under these license terms is limited to the amount you paid for the license concerned. **[OWNER: confirm the cap.]**
- Nothing in these terms limits liability that cannot be limited by law.

## Third-party software

- The software runs on MetaTrader 5, which is made by MetaQuotes Ltd. We are not affiliated with MetaQuotes. Your use of MT5 is governed by MetaQuotes' own terms and your broker's terms.
- We are not responsible for changes to MT5 or to your broker's systems that affect the software.

## Changes to these terms

- We may update these terms, for example to reflect new features or legal requirements. The date at the top of this page shows the latest version.
- Changes will not reduce the core rights of a license you already bought (the number of accounts, the term, and the update window stated on your plan) without your agreement.
- **[OWNER: confirm.]**

## Governing law

- These terms are governed by the same law, and disputes are handled in the same way, as set out in the [Terms of Sale](/legal/terms-of-sale/).

## Questions

If anything here is unclear, ask through the [support form](/support/) before you buy.
