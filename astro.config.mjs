// @ts-check
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'

// The website is fully static: `npm run build` writes HTML/CSS/JS to dist/, served by
// nginx as before. Checkout, licenses and downloads live in the separate store API
// (server/), which nginx proxies at /api/ — see docs/DEPLOY.md.
export default defineConfig({
  site: 'https://neoragnar.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    react(),
    sitemap({
      // Utility pages that should not be indexed.
      filter: (page) => !/\/(checkout|purchases|cart)\//.test(page) && !/\/404\/?$/.test(page),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
})
