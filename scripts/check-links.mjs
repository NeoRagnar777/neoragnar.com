// Checks every internal link, image and #anchor in the built site (dist/).
// Usage: node scripts/check-links.mjs   (runs after `astro build`)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = new URL('../dist/', import.meta.url).pathname
const files = []
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : files.push(join(d, f))))
walk(DIST)
const html = files.filter((f) => f.endsWith('.html'))

const idsCache = new Map()
const idsOf = (file) => {
  if (!idsCache.has(file)) idsCache.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])))
  return idsCache.get(file)
}
const resolveTarget = (path) => {
  const p = decodeURI(path).replace(/^\//, '')
  for (const c of [p, join(p, 'index.html')]) {
    const full = join(DIST, c)
    if (existsSync(full) && statSync(full).isFile()) return full
  }
  return null
}

const problems = []
const external = new Set()
for (const file of html) {
  const page = '/' + relative(DIST, file).replace(/index\.html$/, '')
  const src = readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '')
  for (const m of src.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, '&')
    if (/^(mailto:|tel:|data:|javascript:)/.test(url)) {
      if (url.startsWith('mailto:')) problems.push(`${page}: mailto link exposes an address: ${url}`)
      continue
    }
    if (/^https?:\/\//.test(url)) {
      if (!url.startsWith('https://neoragnar.com')) external.add(url)
      continue
    }
    if (url.startsWith('/api/')) continue
    const [pathPart, hash] = url.split('#')
    const path = pathPart.split('?')[0] || page
    const target = resolveTarget(path.startsWith('/') ? path : join(page, path))
    if (!target) {
      problems.push(`${page}: broken link → ${url}`)
      continue
    }
    if (!/^\/.+\.[a-z0-9]+$/i.test(path) && !path.endsWith('/')) problems.push(`${page}: link without trailing slash → ${url}`)
    if (hash && target.endsWith('.html') && !idsOf(target).has(hash)) problems.push(`${page}: missing anchor → ${url}`)
  }
}

console.log(`checked ${html.length} pages`)
if (external.size) console.log(`external links (${external.size}):\n  ` + [...external].sort().join('\n  '))
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log('no broken internal links or anchors')
