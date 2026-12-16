# Licensing and delivery — design and protocol

Status: **implemented on the server side** (`server/`, covered by tests). The EA side
is specified here so it can be written later; no MQL5 code is part of this repo.

## 1. The model

The usual model for MT5 tools: a **license key** per purchase, **bound to MT5 account
numbers**.

| Rule | Where it is set | Default |
|---|---|---|
| Live accounts bound at once | plan `liveAccounts` | — |
| Demo accounts bound at once | plan `demoAccounts` | unlimited |
| Self-service account changes per rolling 365 days | plan `accountChangesPerYear` | 3 |
| Lifetime or fixed term | plan `termDays` (omit = lifetime) | lifetime |
| Update window | plan `updatesDays` (omit = while valid) | while valid |
| Auto-bind on first run if a slot is free | `LICENSE_AUTO_BIND` | on |
| Offline grace after a successful check | `LICENSE_LEASE_HOURS` | 72 h |

A license is **active**, **expired** (term passed) or **revoked** (full refund,
chargeback/dispute, or by the owner with `npm run admin -- revoke`).

The binding key is the **account number** (`ACCOUNT_LOGIN`). The broker server name is
recorded for support but not enforced, because account numbers are only unique per
broker server; enforcing (login, server) pairs is a one-line change in
`server/src/store.ts` if abuse shows up.

## 2. Purchase → delivery flow

```
 Product page ──Add to cart──▶ /cart/ (email + 2 confirmations)
        │
        ▼ POST /api/checkout {email, items[{product, plan}], acceptTerms}
 Store API: validates items against the product files (prices never come from the browser),
            creates order (pending) + one-time access token (stored hashed),
            asks the payment adapter for a hosted checkout
        │
        ▼ 302 to provider (Stripe Checkout · Paddle overlay on /checkout/pay/ · mock page)
 Buyer pays on the provider's page — card data never touches this site
        │
        ▼ provider → POST /api/webhooks/{stripe|paddle}   (signature verified, idempotent)
 Store API: order → paid (amount + currency checked where the provider reports them)
            one license per item: random key NR-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX (125 bits)
            delivery email (keys + link to My purchases); the provider sends the receipt
        │
        ▼ provider redirects to /checkout/success/#order=…&t=…   (token in the fragment, never sent to servers)
 Success page polls GET /api/orders/:id (Bearer token) → keys + download links
        │
        ▼ GET /api/download/<token>   short-lived HMAC link (30 min) → file from FILES_DIR (outside web root)
 My purchases (/purchases/): sign in with order email + any license key →
            licenses, bound accounts, release/bind, fresh download links, offline certificate
```

Refunds and disputes arrive as webhooks too: a **full refund** marks the order refunded
and revokes its licenses; a **dispute/chargeback** revokes them. Partial refunds are
left for the owner to decide.

Everything above is exercised by `npm test` (33 tests), including an end-to-end run
over HTTP with the mock provider.

## 3. API used by the EA

Base URL: `https://neoragnar.com/api` (the buyer adds `https://neoragnar.com` to
*Tools → Options → Expert Advisors → Allow WebRequest for listed URL*).

### 3.1 Online check — `POST /api/v1/verify`

Request (JSON):

| Field | Value |
|---|---|
| `key` | license key as typed by the buyer (case and spacing are normalised) |
| `product` | the product slug compiled into the EA, e.g. `protector` |
| `account` | `ACCOUNT_LOGIN` as a decimal string |
| `kind` | `live`, or `demo` when `ACCOUNT_TRADE_MODE` is demo/contest |
| `server` | `ACCOUNT_SERVER` (optional, informational) |
| `version` | EA version string (optional) |
| `nonce` | 8–64 random URL-safe characters chosen per request |

Response: `{ "envelope": "NRV1.<payload>.<signature>" }` (HTTP 200 for every licence
outcome; 4xx only for malformed requests or rate limits).

### 3.2 Signed envelope format

```
envelope  = prefix "." payload "." signature
prefix    = "NRV1" (verify response) | "NRL1" (offline certificate)
payload   = base64url(JSON), no padding
signature = base64url(Ed25519(private_key, ASCII bytes of prefix "." payload)), 64 bytes
```

Verify the signature over the ASCII bytes of `prefix.payload` **before** decoding the
JSON. The public key is the raw 32-byte Ed25519 key (base64), printed by
`npm run admin -- keys:generate` and served at `GET /api/v1/public-key`. Embed it in the
EA at compile time — never fetch it at run time.

`NRV1` payload:

```json
{ "v": 1, "ok": true, "status": "active", "product": "protector", "account": "51234567",
  "nonce": "<echo>", "iat": "<ISO time>", "lease_until": "<ISO time>",
  "expires_at": null, "message": "OK" }
```

`status` is one of `active`, `expired`, `revoked`, `not_bound`, `limit_reached`,
`unknown`, `wrong_product`. `lease_until` never extends past `expires_at`.

### 3.3 Offline certificate — `NRL1`

Downloaded by the buyer from My purchases (`.lic` text file). Payload:

```json
{ "v": 1, "lid": "lic_…", "product": "protector",
  "accounts": [{ "account": "51234567", "kind": "live" }],
  "expires_at": null, "updates_until": null, "iat": "<ISO time>" }
```

Valid when the signature verifies, `product` matches, the current `ACCOUNT_LOGIN` is in
`accounts`, and `expires_at` is null or in the future. It cannot be revoked remotely, so
the owner decides how it is offered (see §6).

## 4. What the EA side needs (to be written later)

1. **Inputs**: `LicenseKey` (string), optional `LicenseFile` (name of the `.lic` file in
   `MQL5/Files`).
2. **Account facts**: `AccountInfoInteger(ACCOUNT_LOGIN)`,
   `AccountInfoInteger(ACCOUNT_TRADE_MODE)`, `AccountInfoString(ACCOUNT_SERVER)`.
3. **HTTPS**: `WebRequest("POST", …)` with a JSON body; handle error 4014 (URL not
   allowed) with a clear message telling the buyer what to add in Options.
4. **Crypto**: base64url decode and **Ed25519 verification, which MQL5 does not
   provide** — it needs a port of a reference verifier (including SHA-512, which
   `CryptEncode` does not offer) or a vetted library. Avoid DLLs: they need extra user
   permission and are not allowed in every hosting environment.
5. **JSON**: a small parser for the flat payloads above.
6. **Persistence**: store the last valid envelope (file or global variable) so the tool
   survives restarts during the lease.
7. **Schedule**: check in `OnInit`, then every few hours from `OnTimer`; never on every
   tick. Back off on network errors; keep running until `lease_until`.
8. **Strategy Tester**: `WebRequest` is not available in the tester, so skip the check
   when `MQLInfoInteger(MQL_TESTER)` is true (or allow demo/tester use by design).
9. **Replay protection**: generate a fresh nonce per request and reject responses whose
   nonce, account or product don’t match.
10. **MetaQuotes virtual hosting**: outbound web requests and DLLs may be restricted
    there — the offline certificate is the path for those buyers. Confirm against the
    current hosting rules before release.

## 5. What happens when a check fails — safety first

A trade manager that suddenly stops can leave a position without the management the
trader relies on. Recommended EA behaviour (owner to confirm):

- **Never remove or loosen** existing stop-loss / take-profit levels because of a
  licence problem.
- On failure: show a chart message and an Experts-log line with the exact reason
  (`limit_reached`, `expired`, error 4014…), keep running until `lease_until`, then stop
  managing **new** positions; for a protector, keep protecting positions already open
  until they close.
- Network errors are not licence failures: keep running within the lease.

## 6. Security notes and honest limits

- Keys: 125 random bits, Crockford base32, look-alike characters normalised. Stored in
  the database (it is a secret — back it up encrypted). Order access tokens are stored
  only as SHA-256 hashes.
- Download links and order pages use HMAC / bearer tokens with short lifetimes; files are
  never inside the web root. Path traversal is rejected (tested).
- Webhooks: signature + timestamp tolerance (300 s) + idempotency per event id; a failed
  processing rolls back so the provider's retry is processed again (tested).
- Rate limits on checkout, lookups, verification, contact and notify endpoints.
- **Any client-side licence check can be cracked** by a determined person. This design
  stops casual key sharing and gives clean revocation on refunds; it is not DRM. Do not
  spend effort beyond that before there is evidence of abuse.
- Data the EA sends: key, product, account number, live/demo, server name, version,
  nonce. Nothing else. This is stated in the licence terms.

## 7. Owner decisions

- Auto-bind on first run (default on) vs. bind only on My purchases.
- Lease length (default 72 h) and check interval.
- Whether offline certificates expire (e.g. 90 days) — currently they carry the
  licence's own expiry only.
- Whether demo accounts are unlimited on every plan.
- Revoke on dispute (current) or suspend until resolved.
- EA behaviour on failure (§5).
