import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const pub = 'website/public'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const agents = JSON.parse(readFileSync('ai/context/agents.json', 'utf8'))

writeFileSync(`${pub}/agents.json`, JSON.stringify({ ...agents, version }, null, 2) + '\n')
cpSync('AGENTS.md', `${pub}/AGENTS.md`)
rmSync(`${pub}/ai`, { recursive: true, force: true })
mkdirSync(`${pub}/ai`, { recursive: true })
cpSync('ai/decisions', `${pub}/ai/decisions`, { recursive: true })
console.log(`ai:sync ok (v${version})`)
