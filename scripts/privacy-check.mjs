// Anonymity guard for a PUBLIC repo. Fails if it finds:
//  - images carrying EXIF / XMP / IPTC / ICC-profile metadata (camera, GPS, author, software)
//  - email addresses or secret-looking keys in tracked files
//  - names listed in .privacy-denylist (one per line; that file is git-ignored so the
//    names themselves never get published)
// Usage: npm run check:privacy        Strip metadata: npm run check:privacy -- --fix
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const fix = process.argv.includes('--fix')
const tracked = execSync('git ls-files -co --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean)
const problems = []

// 1. image metadata
for (const f of tracked.filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f))) {
  const meta = await sharp(f).metadata()
  const found = ['exif', 'xmp', 'iptc', 'icc'].filter((k) => meta[k])
  if (!found.length) continue
  if (fix) {
    const buf = await sharp(f).rotate().toBuffer() // rotate() applies EXIF orientation before it is dropped
    writeFileSync(f, buf)
    console.log(`stripped ${found.join('+')} from ${f}`)
  } else problems.push(`${f}: image metadata (${found.join(', ')}) — run with --fix`)
}

// 2. text scan
const ALLOWED_EMAILS = [/@users\.noreply\.github\.com$/i, /@example\.(com|org)$/i, /^noreply@anthropic\.com$/i, /@(y\.co|b\.co|shop\.test|else\.com)$/i]
const deny = existsSync('.privacy-denylist')
  ? readFileSync('.privacy-denylist', 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'))
  : []
const SECRET = /(sk_live_[0-9a-zA-Z]{10,}|rk_live_[0-9a-zA-Z]{10,}|whsec_[0-9a-zA-Z]{20,}|pdl_(live|sdbx)_apikey_[0-9a-z_]+|-----BEGIN (RSA |EC |)PRIVATE KEY-----)/
for (const f of tracked.filter((f) => /\.(md|mdx|ts|tsx|js|mjs|astro|json|css|html|txt|ya?ml|svg|example)$/i.test(f) || f === '.env.example')) {
  if (f === 'package-lock.json' || f.startsWith('scripts/privacy-check')) continue
  const text = readFileSync(f, 'utf8')
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    if (/\.(png|svg|woff2?|js|css)$/.test(m[0])) continue // package@version strings
    if (!ALLOWED_EMAILS.some((re) => re.test(m[0]))) problems.push(`${f}: email address "${m[0]}"`)
  }
  if (SECRET.test(text)) problems.push(`${f}: looks like a secret key`)
  for (const word of deny) if (text.toLowerCase().includes(word.toLowerCase())) problems.push(`${f}: contains a denylisted name`)
}

if (problems.length) {
  console.error(`${problems.length} privacy problem(s):\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`privacy check passed (${tracked.length} files${deny.length ? `, ${deny.length} denylisted names` : ''})`)
