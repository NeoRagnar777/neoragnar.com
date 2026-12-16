# Deploying (for the owner — nothing here has been run)

The site stays where it is: static files served by nginx with Let's Encrypt TLS. The
only addition is the **store API**, a small Node service on the same server, reached
through nginx at `/api/`.

## Why this backend

The current hosting is static-only, but checkout needs a few things a static site can't
do: receive signed webhooks, keep orders and licenses, answer the EA's license check,
and hand out private downloads.

The smallest thing that fits the existing server:

- **One Node process** (`server/`), no framework, using only Node built-ins
  (`node:http`, `node:crypto`, `node:sqlite`) plus the `yaml` parser.
- **SQLite** in one file — a few thousand licenses is tiny; backups are a file copy.
- **Same host**, proxied by nginx — no new cloud account, no new vendor, and no new
  infrastructure identifier that could tie this brand to anything else.

Considered and not chosen: serverless functions plus a hosted database (a new provider
account per service, cold starts, and secrets spread over more places), and running the
license check through a payment provider's license API (none of them can bind to MT5
account numbers).

Requirements: Node **22.18+ or 24 LTS** (runs TypeScript directly; uses `node:sqlite`).

## 1. Build the site

```bash
npm ci
PUBLIC_CHECKOUT_ENABLED=false npm run build   # true only once the API is live and a product is Available
rsync -a --delete dist/ <server>:/var/www/neoragnar/
```

## 2. nginx

Changes from the current setup: real 404s instead of the single-page fallback, clean
URLs (`/products/protector/`), the `/api/` proxy, and security headers.

```nginx
server {
    listen 443 ssl http2;
    server_name neoragnar.com;
    root /var/www/neoragnar;

    # (existing ssl_certificate lines stay as they are)

    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
    add_header Strict-Transport-Security "max-age=31536000" always;
    # Allows Paddle.js on /checkout/pay/ and optional Turnstile; tighten if unused.
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.paddle.com https://challenges.cloudflare.com; frame-src https://*.paddle.com https://challenges.cloudflare.com; connect-src 'self' https://*.paddle.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'self'" always;

    location /_astro/ { expires 1y; add_header Cache-Control "public, immutable"; }

    location /api/ {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 64k;
        proxy_read_timeout 30s;
        access_log off;   # keeps order tokens and license lookups out of logs
    }

    location / {
        try_files $uri $uri/ =404;
    }
    error_page 404 /404.html;
}
```

## 3. Store API service

```bash
# one-time
sudo useradd --system --home /var/lib/neoragnar-store --create-home neoragnar-store
sudo mkdir -p /etc/neoragnar && sudo chmod 700 /etc/neoragnar
sudo -u neoragnar-store npm run admin -- keys:generate /var/lib/neoragnar-store/keys
sudo install -m 600 /dev/null /etc/neoragnar/store.env   # then fill it from .env.example
```

`/etc/systemd/system/neoragnar-store.service`:

```ini
[Unit]
Description=Neo Ragnar store API
After=network.target

[Service]
User=neoragnar-store
WorkingDirectory=/opt/neoragnar-site
EnvironmentFile=/etc/neoragnar/store.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node --disable-warning=ExperimentalWarning server/src/main.ts
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/var/lib/neoragnar-store

[Install]
WantedBy=multi-user.target
```

Production `store.env` essentials: `NODE_ENV=production`, `SITE_URL=https://neoragnar.com`,
`DATA_DIR=/var/lib/neoragnar-store`, `FILES_DIR=/var/lib/neoragnar-store/files`,
`PAYMENT_PROVIDER`, the provider's keys, `LICENSE_SIGNING_PRIVATE_KEY=/var/lib/neoragnar-store/keys/license-signing-private.pem`,
`TOKEN_SECRET` (`openssl rand -hex 32`), `MAIL_TRANSPORT`, `MAIL_FROM`, `MAIL_API_KEY`,
`SUPPORT_INBOX`. The service **refuses to start** in production if any of these are
missing or if the provider is `mock`.

The private signing key never changes once EAs ship with its public key embedded — back
it up offline. Losing it means re-releasing every tool.

## 4. Backups

```bash
# nightly, e.g. from cron as neoragnar-store
sqlite3 /var/lib/neoragnar-store/store.db ".backup '/var/lib/neoragnar-store/backup/store-$(date +%F).db'"
```

Encrypt before copying anywhere off the server: the database holds license keys and
buyer emails.

## 5. Smoke test after deploy

```bash
curl -s https://neoragnar.com/api/health          # {"ok":true,"provider":"…"}
curl -sI https://neoragnar.com/does-not-exist/    # 404
```

Then one real purchase in the provider's test/sandbox mode, a refund, and a check that
the license shows as revoked on My purchases.

## Local, production-like run

```bash
npm run build:test          # checkout on, draft test product included
npm run server              # store API with the mock provider (terminal 1)
npm run preview:full        # site + /api proxy on http://localhost:4321 (terminal 2)
```

Open `/products/zz-test-tool/`, add to cart, pay on the test checkout, then use My purchases.
