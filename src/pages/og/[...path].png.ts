/* Build-time Open Graph images (1200×630): satori renders the layout to SVG
   with embedded fonts, sharp converts it to PNG. No metadata is written. */
import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import sharp from 'sharp'
import { SITE } from '@/config/site'
import { getProducts, STATUS_LABELS, TYPE_LABELS } from '@/lib/products'

type Card = { kicker: string; title: string; sub: string; status?: string }

export const getStaticPaths = (async () => {
  const products = await getProducts()
  const learn = await getCollection('learn')
  const pages: { params: { path: string }; props: Card }[] = [
    { params: { path: 'default' }, props: { kicker: 'MT5 · TRADE MANAGEMENT', title: 'Tools that manage your trades', sub: 'and never take one.' } },
    { params: { path: 'products' }, props: { kicker: 'PRODUCTS', title: 'Trade-management tools for MT5', sub: 'Protection, trailing, break-even, partials, HUD.' } },
    { params: { path: 'learn' }, props: { kicker: 'LEARN', title: 'Guides for MT5 trade management', sub: 'Practical, free, no sign-up.' } },
    { params: { path: 'news' }, props: { kicker: 'NEWS', title: 'News & changelog', sub: 'Every release, dated.' } },
  ]
  for (const p of products)
    pages.push({
      params: { path: `products/${p.id}` },
      props: { kicker: TYPE_LABELS[p.data.type].toUpperCase(), title: p.data.name, sub: p.data.tagline, status: STATUS_LABELS[p.data.status] },
    })
  for (const a of learn) pages.push({ params: { path: `learn/${a.id}` }, props: { kicker: `LEARN · ${a.data.level.toUpperCase()}`, title: a.data.title, sub: a.data.description } })
  return pages
}) satisfies GetStaticPaths

const require = createRequire(import.meta.url)
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`))
const fonts = [
  { name: 'Inter', data: font('@fontsource/inter', 'inter-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
  { name: 'Mono', data: font('@fontsource/geist-mono', 'geist-mono-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
]

const LOGO =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect x="0.75" y="0.75" width="62.5" height="62.5" rx="12" fill="#111" stroke="#2c2c2c" stroke-width="1.5"/><path d="M19 45V19L45 45V19" stroke="#fff" stroke-width="5" stroke-linecap="square"/><rect x="15" y="15" width="8" height="8" fill="#3ee6ff"/><rect x="41" y="41" width="8" height="8" fill="#ff3d8b"/></svg>',
  ).toString('base64')

const h = (type: string, style: Record<string, unknown>, children?: unknown) => ({ type, props: { style, children } })

export const GET: APIRoute = async ({ props }) => {
  const { kicker, title, sub, status } = props as Card
  const tree = h(
    'div',
    {
      // satori boxes are content-box: 1200×630 minus the padding below
      width: 1056,
      height: 502,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-start',
      gap: 120,
      padding: '64px 72px',
      position: 'relative',
      background: '#090909',
      backgroundImage: 'linear-gradient(rgba(62,230,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(62,230,255,0.07) 1px, transparent 1px)',
      backgroundSize: '48px 48px',
      color: '#fff',
      fontFamily: 'Inter',
    },
    [
      h('div', { display: 'flex', alignItems: 'center', width: '100%' }, [
        { type: 'img', props: { src: LOGO, width: 56, height: 56, style: { marginRight: 20 } } },
        h('div', { fontSize: 30, flexGrow: 1 }, SITE.name),
        status
          ? h('div', { display: 'flex', flexShrink: 0, fontFamily: 'Mono', fontSize: 22, color: '#ffc23d', border: '2px solid #ffc23d', padding: '6px 18px', borderRadius: 999 }, status.toUpperCase())
          : h('div', { display: 'flex' }, ''),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', width: '100%' }, [
        h('div', { display: 'flex', fontFamily: 'Mono', fontSize: 24, color: '#3ee6ff', letterSpacing: 2 }, `// ${kicker}`),
        h('div', { fontSize: title.length > 48 ? 56 : 68, lineHeight: 1.1, marginTop: 24, maxWidth: 1000 }, title),
        h('div', { fontSize: 34, lineHeight: 1.3, marginTop: 16, color: '#8f8f8f', maxWidth: 1000 }, sub.length > 100 ? sub.slice(0, sub.lastIndexOf(' ', 97)) + '…' : sub),
      ]),
      h('div', { display: 'flex', justifyContent: 'space-between', position: 'absolute', left: 72, right: 72, bottom: 56, fontFamily: 'Mono', fontSize: 20, color: '#808080' }, [
        h('div', { display: 'flex' }, 'neoragnar.com'),
        h('div', { display: 'flex' }, 'MetaTrader 5 · never opens a trade'),
      ]),
    ],
  )
  const svg = await satori(tree as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts })
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } })
}
