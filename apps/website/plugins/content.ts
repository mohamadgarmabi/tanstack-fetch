import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import matter from 'gray-matter'
import type { Plugin } from 'vite'
import { renderMarkdown } from './markdown.ts'

export interface ContentEntry {
  /** Route path without base, no trailing slash (`/guide/react`, `/blog`). */
  path: string
  /** File path relative to `content/`. */
  file: string
  section: string
  title: string
  description: string
  date?: string
  category?: string
  tags: string[]
  cover?: string
  noindex: boolean
  hidden: boolean
  modified?: string
  headings: string[]
  excerpt: string
  readingMinutes: number
  /** `titleTemplate: false` in frontmatter: keep the exact SEO title. */
  exactTitle: boolean
  canonical?: string
}

const VIRTUAL = 'virtual:content-index'
const RESOLVED = `\0${VIRTUAL}`

const walk = (dir: string, out: string[] = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (name.endsWith('.md')) out.push(full)
  }
  return out
}

const toRoutePath = (file: string) => {
  const path = '/' + file.replace(/\.md$/, '').replace(/(^|\/)index$/, '')
  return path.replace(/\/$/, '') || '/'
}

const toIsoDay = (value: unknown) => {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(String(value))
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10)
}

const git = (args: string[], cwd: string) => execFileSync('git', args, { cwd, encoding: 'utf8' })

let renamesCache: Map<string, string> | undefined
/** Uncommitted moves (`git status`), absolute new path → absolute old path. */
const pendingRenames = (cwd: string) => {
  if (renamesCache) return renamesCache
  renamesCache = new Map()
  try {
    const top = git(['rev-parse', '--show-toplevel'], cwd).trim()
    for (const line of git(['status', '--porcelain=v1', '-M'], cwd).split('\n')) {
      const match = /^R. (.+) -> (.+)$/.exec(line)
      if (match) renamesCache.set(join(top, match[2]), join(top, match[1]))
    }
  } catch {
    // not a git checkout: dates fall back to front matter
  }
  return renamesCache
}

/**
 * Day of the last commit that changed the file's content. Commits that only moved it
 * (100% similar renames, such as the move into apps/website) are skipped, so a move does not
 * mark every page as changed in the sitemap.
 */
const gitDay = (file: string) => {
  const cwd = dirname(file)
  const target = pendingRenames(cwd).get(file) ?? file
  try {
    const out = git(
      ['log', '--follow', '-M', '--format=%x00%cI', '--name-status', '--', target],
      cwd,
    )
    for (const block of out.split('\0').slice(1)) {
      const [date, ...rest] = block.trim().split('\n')
      const status = rest.find((line) => line.trim())?.split('\t')[0]
      if (status === 'R100') continue
      return toIsoDay(date)
    }
  } catch {
    // fall through
  }
  return undefined
}

const strip = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^:{3,}.*$/gm, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const buildIndex = (root: string): ContentEntry[] => {
  const dir = join(root, 'content')
  return walk(dir)
    .map((full): ContentEntry => {
      const file = relative(dir, full)
      const { data, content } = matter(readFileSync(full, 'utf8'))
      const h1 = content.match(/^#\s+(.+)$/m)?.[1]?.trim()
      const headings = [
        ...content.replace(/```[\s\S]*?```/g, '').matchAll(/^#{2,3}\s+(.+)$/gm),
      ].map((m) => m[1].trim())
      return {
        path: toRoutePath(file),
        file,
        section: file.split('/')[0].replace(/\.md$/, ''),
        title: String(data.title ?? h1 ?? file),
        description: String(data.description ?? ''),
        date: toIsoDay(data.date),
        category: data.category ? String(data.category) : undefined,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        cover: data.cover ? String(data.cover) : undefined,
        noindex: data.noindex === true,
        hidden: data.hidden === true,
        modified: gitDay(full) ?? toIsoDay(data.date),
        headings,
        excerpt: strip(content).slice(0, 1800),
        exactTitle: data.titleTemplate === false,
        canonical: data.canonical ? String(data.canonical) : undefined,
        readingMinutes: Math.max(1, Math.round(strip(content).split(' ').length / 220)),
      }
    })
    .sort((a, b) => a.path.localeCompare(b.path))
}

export const contentPlugin = (): Plugin => {
  const root = resolve(import.meta.dirname, '..')
  const publicDir = join(root, 'public')
  const contentDir = join(root, 'content') + '/'
  return {
    name: 'tf-content',
    enforce: 'pre',
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : undefined),
    load(id) {
      if (id === RESOLVED) return `export default ${JSON.stringify(buildIndex(root))}`
    },
    async transform(code, id) {
      const clean = id.split('?')[0]
      if (!clean.startsWith(contentDir) || !clean.endsWith('.md')) return
      const rendered = await renderMarkdown(code, publicDir)
      return { code: `export default ${JSON.stringify(rendered)}`, map: null }
    },
    handleHotUpdate({ file, server }) {
      if (file.startsWith(contentDir)) {
        const mod = server.moduleGraph.getModuleById(RESOLVED)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
    },
  }
}
