import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { buildIndex, contentPlugin } from './plugins/content.ts'

const SITE = 'https://mohamadgarmabi.github.io'
const BASE = '/tanstack-fetch'
const lib = (path: string) =>
  resolve(import.meta.dirname, '../../packages/tanstack-fetch/src', path)
const entries = buildIndex(import.meta.dirname)

export default defineConfig({
  base: `${BASE}/`,
  resolve: {
    alias: [
      { find: /^tanstack-fetch\/sse$/, replacement: lib('sse/index.ts') },
      { find: /^tanstack-fetch\/live$/, replacement: lib('live/index.ts') },
      { find: /^tanstack-fetch\/react$/, replacement: lib('react/index.ts') },
      { find: /^tanstack-fetch\/plugins$/, replacement: lib('plugins-entry.ts') },
      { find: /^tanstack-fetch\/devtools$/, replacement: lib('devtools/index.ts') },
      { find: /^tanstack-fetch\/mock$/, replacement: lib('mock.ts') },
      { find: /^tanstack-fetch$/, replacement: lib('index.ts') },
      { find: '@', replacement: resolve(import.meta.dirname, 'src') },
    ],
  },
  server: { fs: { allow: ['../..'] } },
  plugins: [
    contentPlugin(),
    tailwindcss(),
    tanstackStart({
      router: { basepath: BASE },
      sitemap: { enabled: true, host: `${SITE}${BASE}` },
      prerender: { enabled: true, crawlLinks: false, failOnError: true, autoSubfolderIndex: true },
      pages: [
        { path: '/' },
        // Rendered by the router's not-found component; postbuild moves it to 404.html.
        { path: '/404', sitemap: { exclude: true } },
        ...entries.map((entry) => ({
          path: entry.path,
          sitemap: entry.noindex ? { exclude: true } : { lastmod: entry.modified },
        })),
      ].filter((page, index, all) => all.findIndex((other) => other.path === page.path) === index),
    }),
    react(),
  ],
})
