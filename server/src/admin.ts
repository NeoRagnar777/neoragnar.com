/* Owner's command-line tool. Run on the server:
     npm run admin -- <command> [args]

   keys:generate <dir>            create an Ed25519 signing key pair in <dir> (private key file mode 600)
   orders [n]                     list the latest n orders (default 20)
   license <key>                  show one license with its bound accounts
   revoke <key> <reason…>         revoke a license (e.g. chargeback, abuse)
   reset-changes <key>            clear the yearly account-change counter (goodwill)
   grant <email> <product> <plan> issue a license without payment (review copies, replacements)
   notify-list <product>          print the notify-me emails for a product (for the launch email) */

import { generateKeyPairSync } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { loadConfig } from './config.ts'
import { loadCatalog } from './catalog.ts'
import { newLicenseKey, normaliseKey, randomId, rawPublicKeyB64 } from './crypto.ts'
import { now, openDb } from './db.ts'

const [cmd, ...args] = process.argv.slice(2)
const cfg = loadConfig()

function usage(): never {
  console.log('commands: keys:generate <dir> · orders [n] · license <key> · revoke <key> <reason> · reset-changes <key> · grant <email> <product> <plan> · notify-list <product>')
  process.exit(1)
}

if (cmd === 'keys:generate') {
  const dir = resolve(args[0] ?? usage())
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const kp = generateKeyPairSync('ed25519')
  writeFileSync(join(dir, 'license-signing-private.pem'), kp.privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 })
  writeFileSync(join(dir, 'license-signing-public.pem'), kp.publicKey.export({ type: 'spki', format: 'pem' }))
  console.log(`Wrote key pair to ${dir}. Set LICENSE_SIGNING_PRIVATE_KEY=${join(dir, 'license-signing-private.pem')}`)
  console.log(`Public key for the EA (raw Ed25519, base64): ${rawPublicKeyB64(kp.publicKey)}`)
  process.exit(0)
}

const db = openDb(join(cfg.dataDir, 'store.db'))

switch (cmd) {
  case 'orders': {
    const rows = db.prepare('SELECT id, status, email, currency, subtotal_cents, created_at FROM orders ORDER BY created_at DESC LIMIT ?').all(Number(args[0] ?? 20))
    console.table(rows)
    break
  }
  case 'license': {
    const lic = db.prepare('SELECT * FROM licenses WHERE key = ?').get(normaliseKey(args[0] ?? usage())) as { id: string } | undefined
    if (!lic) {
      console.log('not found')
      break
    }
    console.log(lic)
    console.table(db.prepare('SELECT account, kind, server, created_at, last_seen_at, released_at FROM activations WHERE license_id = ?').all(lic.id))
    break
  }
  case 'revoke': {
    const reason = args.slice(1).join(' ') || 'revoked by owner'
    const r = db.prepare(`UPDATE licenses SET status='revoked', revoked_at=?, revoke_reason=? WHERE key=? AND status='active'`).run(now(), reason, normaliseKey(args[0] ?? usage()))
    console.log(r.changes ? 'revoked' : 'no active license with that key')
    break
  }
  case 'reset-changes': {
    const lic = db.prepare('SELECT id FROM licenses WHERE key = ?').get(normaliseKey(args[0] ?? usage())) as { id: string } | undefined
    if (lic) db.prepare(`DELETE FROM account_changes WHERE license_id = ? AND action = 'release'`).run(lic.id)
    console.log(lic ? 'change counter reset' : 'not found')
    break
  }
  case 'grant': {
    const [email, product, planId] = args
    if (!email || !product || !planId) usage()
    const catalog = loadCatalog(cfg.productsDir, { includeDrafts: true })
    const plan = catalog.get(product)?.plans.find((p) => p.id === planId)
    if (!plan) {
      console.log('unknown product/plan (the plan needs a price in the product file)')
      break
    }
    const key = newLicenseKey()
    const created = new Date()
    db.prepare(
      `INSERT INTO licenses (id, key, order_id, email, product, plan, status, max_live, max_demo, change_limit, expires_at, updates_until, created_at)
       VALUES (?, ?, NULL, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomId('lic', 9), key, email.toLowerCase(), product, planId, plan.liveAccounts, plan.demoAccounts, plan.accountChangesPerYear,
      plan.termDays ? new Date(created.getTime() + plan.termDays * 864e5).toISOString() : null,
      plan.updatesDays ? new Date(created.getTime() + plan.updatesDays * 864e5).toISOString() : null,
      created.toISOString(),
    )
    console.log(`issued ${key} to ${email}`)
    break
  }
  case 'notify-list': {
    const rows = db.prepare('SELECT email FROM notify_signups WHERE product = ? ORDER BY created_at').all(args[0] ?? usage()) as { email: string }[]
    for (const r of rows) console.log(r.email)
    break
  }
  default:
    usage()
}
