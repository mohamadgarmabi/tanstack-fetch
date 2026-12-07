import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = join(fileURLToPath(import.meta.url), '..')
const root = join(__dirname, '..')
const pub = join(root, 'apps', 'website', 'public')
const { version } = JSON.parse(readFileSync(join(root, 'packages', 'tanstack-fetch', 'package.json'), 'utf8'))
const agents = JSON.parse(readFileSync(join(root, 'ai', 'context', 'agents.json'), 'utf8'))

writeFileSync(join(pub, 'agents.json'), JSON.stringify({ ...agents, version }, null, 2) + '\n')
cpSync(join(root, 'AGENTS.md'), join(pub, 'AGENTS.md'))
rmSync(join(pub, 'ai'), { recursive: true, force: true })
mkdirSync(join(pub, 'ai'), { recursive: true })
cpSync(join(root, 'ai', 'decisions'), join(pub, 'ai', 'decisions'), { recursive: true })
console.log(`ai:sync ok (v${version})`)
