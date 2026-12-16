# Payments — provider comparison, recommendation and the adapter

Research date: December 2026. Fees and policies change; re-check each provider's own
pages before signing up. Items marked *(unverified)* could not be confirmed from the
provider's own documentation.

## The one thing to know first

**Every payment provider will require the owner's real identity** (KYC: legal name,
address, date of birth, ID document, bank account), whatever is shown to buyers. A
pseudonymous brand only controls what **buyers** see. With a *merchant of record*
(MoR), buyers' receipts and card statements name the MoR, and the MoR is the legal
seller — the owner's name does not have to appear in the checkout, on receipts or on
statements. With a *direct processor* the owner (or the owner's company) is the legal
seller, and consumer law in many places (EU/UK distance-selling rules, for example)
requires the seller's identity and a geographic address to be shown to buyers.

The most robust way to keep a personal name off everything a buyer can see is to sell
through a **company** (and, if wanted, a registered-agent address). That is a legal and
tax question for the owner's advisor.

## Comparison

Example sale: one $79 license, US card.

| | Paddle (MoR) | Stripe Managed Payments (MoR) | Stripe direct | Gumroad (MoR) | MQL5 Market | Lemon Squeezy |
|---|---|---|---|---|---|---|
| Fees (headline) | 5% + $0.50, all-inclusive | Stripe's standard fee + 3.5% (≈ 6.4% + $0.30 for US cards) | 2.9% + $0.30 (+ Stripe Tax if used) | 10% + $0.50 (sources conflict on whether card processing is extra) | 20% commission | — |
| Fee on $79 | ≈ $4.45 | ≈ $5.36 | ≈ $2.59 + your own tax compliance costs | ≈ $8.40 (up to ≈ $10.99) | $15.80 | — |
| Who is the seller / tax | Paddle — collects and remits VAT/GST/US sales tax | Link (Stripe) — handles tax in 80+ countries | **You** — you register, collect and file VAT/sales tax; Stripe Tax only calculates | Gumroad — since 2025 | The Market | Shutting down |
| Trading-software policy | AUP (Apr 2026) bans “investment or financial advice, including trading signals and strategies” and regulated financial services. A utility that never trades or advises is arguably outside that, but **Paddle reviews each domain — ask before building on it** | Not named; eligibility review by business type | Not named; “investment and brokerage services” restricted | Bans signals and profit promises; EAs are listed there in practice | Allowed | — |
| Files and license keys | You deliver (this repo's license server) | You deliver (this repo's license server) | You deliver (this repo's license server) | Native files + license-key API (no secret needed) | Native, but **third-party license checks (incl. WebRequest) are forbidden** | — |
| What buyers see about the seller | Card statement `PADDLE.NET* <descriptor>` *(third-party sources)*; Paddle is the seller on invoices | Statement `LINK.COM* <descriptor>`; “Sold through Link”; receipts from Link | Your DBA/business name on statement; your business details on receipts; legally required seller identity and address in many regions | Creator profile name | **Seller's name is public** (Market rules) | — |
| Seller requirements | ID check + domain review; individuals and companies | Full KYC; 39 seller countries; eligibility review | Full KYC | KYC *(details unverified)* | ID check; anonymous seller accounts not permitted | — |
| Status | Active | Generally available since Apr 2026 | Active | Active | Active | **No new sign-ups; payments stop 31 Mar 2027** |

Also considered: **Payhip** (runs on your own Stripe/PayPal account, so their identity
rules apply; its license API needs a secret, so an EA can't call it directly);
**FastSpring** (MoR, quoted pricing, trading-software policy unverified); **crypto**
(BTCPay Server self-hosted needs no KYC, but it is not an MoR — all tax obligations stay
with the seller, converting to fiat requires KYC at an exchange, and retail buyers
convert poorly).

None of the options binds a license to an MT5 account number, so a small license
server is needed in every case — it is built in `server/` (see
[LICENSING-AND-DELIVERY.md](LICENSING-AND-DELIVERY.md)).

## Recommendation

**Paddle, if it approves the domain; otherwise Stripe Managed Payments.** Both adapters
are implemented, so the choice is configuration, not code.

Why Paddle first:

1. It is a merchant of record built for software: buyers see Paddle as the seller,
   Paddle handles VAT/sales tax worldwide, and the owner's name is not on the receipt or
   statement.
2. Lowest all-in fee of the MoR options at typical prices (≈ $4.45 on $79 vs ≈ $5.36).
3. Proper API and signed webhooks, which the license server needs.
4. The products are **utilities that never open trades and give no signals or
   strategies**. That is the distinction to put to Paddle's review in writing *before*
   going live, quoting the behaviour tables from the product pages.

If Paddle declines, or the owner is in one of Stripe Managed Payments' 39 countries and
prefers Stripe: use the Stripe adapter with Managed Payments enabled. If neither is
available, Stripe direct works with the same adapter, but then the owner (or their
company) is the legal seller and must handle tax registration and show seller details.

Not recommended: Lemon Squeezy (closing), MQL5 Market (public seller name, forbids this
license system), Gumroad as primary (highest fees, unsigned webhooks — fine as a
fallback storefront).

## The adapter

All provider code is in `server/src/providers/`. A provider does two things:

```ts
interface PaymentProvider {
  createCheckout(input: { orderId, email, currency, lines[], successUrl, cancelUrl }): Promise<{ url, sessionId }>
  parseWebhook(rawBody: string, headers): PaymentEvent   // verifies the signature, throws if invalid
}
// PaymentEvent = paid | refunded | disputed | ignored  (provider-neutral)
```

Everything else — orders, licenses, delivery, email, self-service — is shared in
`server/src/store.ts`. Prices always come from the product files; the browser only sends
product and plan ids.

| `PAYMENT_PROVIDER` | Checkout | Webhook endpoint | Signature |
|---|---|---|---|
| `mock` | `/checkout/test/` on this site | `/api/webhooks/mock` | HMAC-SHA256 of the body (local only; refused in production) |
| `stripe` | Stripe Checkout Session (inline `price_data`) | `/api/webhooks/stripe` | `Stripe-Signature: t=…,v1=…` HMAC-SHA256 of `t.body`, 5-min tolerance |
| `paddle` | Paddle transaction → `/checkout/pay/?_ptxn=…` opens Paddle.js | `/api/webhooks/paddle` | `Paddle-Signature: ts=…;h1=…` HMAC-SHA256 of `ts:body`, 5-min tolerance |

### Setting up Stripe (owner)

1. Create the account (and apply for Managed Payments if eligible). Set the statement
   descriptor to the brand.
2. Webhook endpoint `https://neoragnar.com/api/webhooks/stripe` with events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `charge.refunded`, `charge.dispute.created`.
3. Put `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the server's env file, set
   `PAYMENT_PROVIDER=stripe`. With Stripe Tax, set `STRIPE_AUTOMATIC_TAX=true`.
4. *(unverified)* If Stripe's Managed Payments documentation requires an extra Checkout
   Session parameter for your account, add it at the marked line in
   `server/src/providers/stripe.ts`. Test in Stripe test mode first.

### Setting up Paddle (owner)

1. Create the account; complete verification and the domain review.
2. Set the **default payment link** to `https://neoragnar.com/checkout/pay/`.
3. Notification destination `https://neoragnar.com/api/webhooks/paddle` with
   `transaction.completed`, `adjustment.created`, `adjustment.updated`.
4. Server env: `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, `PADDLE_SANDBOX=false`,
   `PAYMENT_PROVIDER=paddle`. Site build env: `PUBLIC_PADDLE_CLIENT_TOKEN`,
   `PUBLIC_PADDLE_SANDBOX=false`.
5. Test end to end in Paddle's sandbox first.

### Adding another provider

Implement the two functions in a new file next to `stripe.ts`, add it to
`providers/index.ts`, and add signature tests like `server/test/webhooks.test.ts`.

## Things only the owner can do

- Open the provider account(s) with their real identity (or a company's).
- Ask Paddle (and/or Stripe) in writing whether MT5 trade-management utilities are
  acceptable, before launch.
- Decide on a company, tax registrations (needed for Stripe direct), and the statement
  descriptor.
- Keep the email, provider and cloud accounts for this brand **separate** from any other
  project.
