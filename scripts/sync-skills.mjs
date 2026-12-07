import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = join(fileURLToPath(import.meta.url), '..')
const root = join(__dirname, '..')
const pub = join(root, 'apps', 'website', 'public')

rmSync(join(pub, 'skills', 'tanstack-fetch'), { recursive: true, force: true })
mkdirSync(join(pub, 'skills', 'tanstack-fetch'), { recursive: true })
cpSync(join(root, '.agents', 'skills', 'tanstack-fetch'), join(pub, 'skills', 'tanstack-fetch'), { recursive: true })
console.log('skills:sync ok')