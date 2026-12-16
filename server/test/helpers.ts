import { generateKeyPairSync } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalogFrom, type CatalogProduct } from '../src/catalog.ts'
import { openDb } from '../src/db.ts'
import { memoryMailer } from '../src/mail.ts'
import { createMockProvider } from '../src/providers/mock.ts'
import type { PaymentProvider } from '../src/providers/types.ts'
import type { StoreContext } from '../src/store.ts'

export const MOCK_SECRET = 'test-mock-secret'

export const PRODUCTS: CatalogProduct[] = [
  {
    slug: 'guard',
    name: 'Guard',
    status: 'available',
    version: '1.1.0',
    releases: [
      { version: '1.0.0', date: '2027-01-01' },
      { version: '1.1.0', date: '2027-06-01' },
    ],
    plans: [
      { id: 'single', name: 'Single account', priceCents: 4900, currency: 'USD', termDays: null, liveAccounts: 1, demoAccounts: -1, accountChangesPerYear: 2, updatesDays: null },
      { id: 'year', name: '1-year, 3 accounts', priceCents: 7900, currency: 'USD', termDays: 365, liveAccounts: 3, demoAccounts: 2, accountChangesPerYear: 3, updatesDays: 100 },
    ],
  },
  { slug: 'later', name: 'Later', status: 'coming-soon', version: null, releases: [], plans: [] },
  {
    slug: 'euro', name: 'Euro', status: 'available', version: '1.0.0', releases: [],
    plans: [{ id: 'single', name: 'Single', priceCents: 1000, currency: 'EUR', termDays: null, liveAccounts: 1, demoAccounts: -1, accountChangesPerYear: 1, updatesDays: null }],
  },
]

export function makeCtx(opts: { provider?: PaymentProvider; now?: () => Date } = {}) {
  const filesDir = mkdtempSync(join(tmpdir(), 'nr-files-'))
  for (const v of ['1.0.0', '1.1.0']) {
    mkdirSync(join(filesDir, 'guard', v), { recursive: true })
    writeFileSync(join(filesDir, 'guard', v, 'Guard.ex5'), `binary ${v}`)
  }
  const mailer = memoryMailer()
  const kp = generateKeyPairSync('ed25519')
  const ctx: StoreContext = {
    db: openDb(':memory:'),
    catalog: catalogFrom(PRODUCTS),
    provider: opts.provider ?? createMockProvider({ webhookSecret: MOCK_SECRET, siteUrl: 'https://shop.test' }),
    mailer,
    siteUrl: 'https://shop.test',
    filesDir,
    tokenSecret: 'test-token-secret-0123456789abcdef0123456789',
    signingKey: kp.privateKey,
    leaseHours: 72,
    autoBindOnFirstUse: true,
    downloadLinkMinutes: 30,
    now: opts.now,
  }
  return { ctx, mailer, publicKey: kp.publicKey }
}
