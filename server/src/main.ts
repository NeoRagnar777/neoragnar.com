/* Entry point: `npm run server` (development) or the systemd unit in
   docs/DEPLOY.md (production). */

import { createServer } from 'node:http'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { assertProductionReady, loadConfig } from './config.ts'
import { createApp } from './app.ts'
import { loadCatalog } from './catalog.ts'
import { openDb } from './db.ts'
import { createMailer } from './mail.ts'
import { createProvider } from './providers/index.ts'
import type { StoreContext } from './store.ts'

const cfg = loadConfig()
assertProductionReady(cfg)

if (cfg.env !== 'production') {
  // Development conveniences: throwaway secrets so the flow runs with zero setup.
  if (!cfg.license.privateKey) {
    const kp = generateKeyPairSync('ed25519')
    cfg.license.privateKey = kp.privateKey
    cfg.license.publicKey = kp.publicKey
    console.warn('[dev] Using a throwaway license signing key (set LICENSE_SIGNING_PRIVATE_KEY to persist).')
  }
  if (!cfg.license.tokenSecret) cfg.license.tokenSecret = randomBytes(32).toString('hex')
}

const db = openDb(join(cfg.dataDir, 'store.db'))
const catalog = loadCatalog(cfg.productsDir, { includeDrafts: cfg.allowDraftProducts })
const provider = createProvider(cfg)

const ctx: StoreContext = {
  db,
  catalog,
  provider,
  mailer: createMailer(cfg),
  siteUrl: cfg.siteUrl,
  filesDir: cfg.filesDir,
  tokenSecret: cfg.license.tokenSecret,
  signingKey: cfg.license.privateKey,
  leaseHours: cfg.license.leaseHours,
  autoBindOnFirstUse: cfg.license.autoBindOnFirstUse,
  downloadLinkMinutes: cfg.license.downloadLinkMinutes,
}

const server = createServer(createApp({ ctx, cfg, db }))
server.listen(cfg.port, cfg.host, () => {
  console.log(
    `store api on http://${cfg.host}:${cfg.port} · provider=${provider.id} · mail=${cfg.mail.transport} · products=${catalog
      .all()
      .map((p) => p.slug)
      .join(',')}`,
  )
})

for (const sig of ['SIGINT', 'SIGTERM'] as const)
  process.on(sig, () => {
    server.close(() => {
      db.close()
      process.exit(0)
    })
  })
