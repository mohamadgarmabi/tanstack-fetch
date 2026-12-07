import index from 'virtual:content-index'
import type { ContentEntry } from '../../plugins/content'
import type { RenderedMarkdown } from '../../plugins/markdown'
import { BASE } from '@/site.config'
import covers from '../../scripts/motion/pages.json'

export type { ContentEntry }
export const entries = index
const byPath = new Map(entries.map((entry) => [entry.path, entry]))
const loaders = import.meta.glob<RenderedMarkdown>('/content/**/*.md', { import: 'default' })
const coverByFile = new Map((covers as { md: string; cover: string }[]).map((c) => [c.md, c.cover]))

export const withBase = (path: string) => (path.startsWith('/') ? `${BASE}${path}` : path)

export const normalizePath = (path: string) => path.replace(/\/+$/, '') || '/'

export const getEntry = (path: string) => byPath.get(normalizePath(path))
export const hasEntry = (path: string) => byPath.has(normalizePath(path))
export const coverFor = (entry: ContentEntry) => entry.cover ?? coverByFile.get(entry.file)

export const loadPage = async (entry: ContentEntry) => {
  const load = loaders[`/content/${entry.file}`]
  if (!load) throw new Error(`Missing content module for ${entry.file}`)
  return load()
}

export const blogPosts = () =>
  entries
    .filter((entry) => entry.section === 'blog' && entry.path !== '/blog' && !entry.hidden)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
