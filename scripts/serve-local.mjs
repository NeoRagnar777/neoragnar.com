// Production-like local server: serves dist/ the way the nginx config in
// docs/DEPLOY.md does (clean URLs, real 404s, long-cache assets) and proxies
// /api/ to the store API on 127.0.0.1:8787. For local testing only.
// Usage: npm run build:test && npm run server   (other terminal)   then   npm run preview:full
import { createServer, request } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const DIST = new URL('../dist/', import.meta.url).pathname
const PORT = Number(process.env.PORT_WEB ?? 4321)
const API = { host: '127.0.0.1', port: Number(process.env.PORT ?? 8787) }
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json', '.webp': 'image/webp', '.ico': 'image/x-icon' }

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x')
  if (url.pathname.startsWith('/api/')) {
    const p = request({ ...API, path: req.url, method: req.method, headers: { ...req.headers, 'x-real-ip': req.socket.remoteAddress } }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers)
      r.pipe(res)
    })
    p.on('error', () => {
      res.writeHead(502, { 'Content-Type': 'application/json' })
      res.end('{"error":"api_down","message":"The store API is not running."}')
    })
    return req.pipe(p)
  }
  const safe = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '')
  let file = join(DIST, safe)
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!url.pathname.endsWith('/')) {
      res.writeHead(301, { Location: url.pathname + '/' + url.search })
      return res.end()
    }
    file = join(file, 'index.html')
  }
  let status = 200
  if (!existsSync(file) || !file.startsWith(DIST)) {
    status = 404
    file = join(DIST, '404.html')
  }
  const headers = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }
  if (file.includes('/_astro/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable'
  res.writeHead(status, headers)
  createReadStream(file).pipe(res)
}).listen(PORT, () => console.log(`site on http://localhost:${PORT} (API proxied to :${API.port})`))
