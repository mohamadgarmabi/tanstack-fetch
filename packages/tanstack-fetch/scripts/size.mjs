import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const root = new URL('../dist/', import.meta.url).pathname
const targets = [
  'index.js',
  'sse.js',
  'live.js',
  'plugins.js',
  'react.js',
  'vue.js',
  'trpc.js',
  'devtools.js',
  'mock.js',
  'sse-shared.js',
  'cli.js',
]

console.log('tanstack-fetch gzip (minified, no sourcemaps)\n')

for (const name of targets) {
  const raw = readFileSync(join(root, name))
  const gzip = gzipSync(raw, { level: 9 })
  const kb = (gzip.byteLength / 1024).toFixed(2)
  console.log(
    `${name.padEnd(14)} raw ${String(raw.byteLength).padStart(6)}B   gzip ${String(gzip.byteLength).padStart(5)}B  (${kb}KB)`,
  )
}

console.log('\nImport guide:')
console.log('  tanstack-fetch           → index.js   (HTTP only)')
console.log('  tanstack-fetch/sse       → sse.js     (HTTP + SSE)')
console.log('  tanstack-fetch/live      → live.js    (HTTP + SSE + WebSocket + NDJSON)')
console.log('  tanstack-fetch/plugins   → plugins.js')
console.log('  tanstack-fetch/react     → react.js')
console.log('  tanstack-fetch/vue       → vue.js')
console.log('  tanstack-fetch/trpc      → trpc.js')
console.log('  tanstack-fetch/devtools  → devtools.js')
console.log('  tanstack-fetch/mock      → mock.js')
