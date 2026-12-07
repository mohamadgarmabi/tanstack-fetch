import { blogPosts, type ContentEntry } from '@/lib/content'

export const BLOG_CATEGORIES = ['Tutorials', 'Framework guides', 'Releases'] as const
export type BlogCategory = (typeof BLOG_CATEGORIES)[number]

export interface CategoryMeta {
  slug: string
  label: BlogCategory
  blurb: string
  tone: 'tutorial' | 'framework' | 'release'
  glyph: string
}

export const CATEGORY_META: Record<BlogCategory, CategoryMeta> = {
  Tutorials: { slug: 'tutorials', label: 'Tutorials', blurb: 'Step-by-step builds with the TanStack ecosystem.', tone: 'tutorial', glyph: '◆' },
  'Framework guides': { slug: 'frameworks', label: 'Framework guides', blurb: 'Deep dives per stack — React, Vue, Solid, Angular, Svelte.', tone: 'framework', glyph: '▲' },
  Releases: { slug: 'releases', label: 'Releases', blurb: 'What shipped in each tanstack-fetch version.', tone: 'release', glyph: '●' },
}

export const categoryBySlug = (slug: string | null) => Object.values(CATEGORY_META).find((meta) => meta.slug === slug)

export interface BlogPost {
  url: string
  title: string
  description: string
  date: string
  category: BlogCategory
  tags: string[]
  cover?: string
  readingMinutes: number
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
export const formatDate = (isoDay: string) => DATE_FORMAT.format(new Date(`${isoDay}T00:00:00Z`))

const toPost = (entry: ContentEntry): BlogPost => ({
  url: entry.path,
  title: entry.title.replace(/\s+\|.*$/, ''),
  description: entry.description,
  date: entry.date ?? '1970-01-01',
  category: (BLOG_CATEGORIES as readonly string[]).includes(entry.category ?? '') ? (entry.category as BlogCategory) : 'Tutorials',
  tags: entry.tags,
  cover: entry.cover,
  readingMinutes: entry.readingMinutes,
})

export const posts: BlogPost[] = blogPosts()
  .map(toPost)
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))

export const findPost = (path: string) => posts.find((post) => post.url === path)

/** Same category first, then shared tags, newest wins ties. */
export const relatedPosts = (current: BlogPost, limit = 3) =>
  posts
    .filter((post) => post.url !== current.url)
    .map((post) => ({
      post,
      score: (post.category === current.category ? 2 : 0) + post.tags.filter((tag) => current.tags.includes(tag)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .slice(0, limit)
    .map(({ post }) => post)
