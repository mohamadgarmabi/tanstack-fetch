import type { ContentEntry } from './content'
import { coverFor } from './content'
import { buildJsonLd, DEFAULT_DESCRIPTION } from './jsonld'
import { AUTHOR_NAME, AUTHOR_URL, SITE_NAME, SITE_URL } from '@/site.config'

const OG_IMAGE = `${SITE_URL}/images/docs-og-banner.png`
export const HOME_TITLE = 'tanstack-fetch: typed fetch client for TanStack Query'
const HOME_DESCRIPTION =
  'Typed fetch client for TanStack Query: returns data, throws a typed FetchError and honors AbortSignal. 3.97KB core; SSR, SSE and WebSocket are opt-in.'

export const absoluteUrl = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`)

interface PageSeo {
  path: string
  title: string
  description: string
  exactTitle?: boolean
  image?: string
  kind: 'blog' | 'doc' | 'other'
  section?: string
  published?: string
  modified?: string
  tags?: string[]
  noindex?: boolean
  canonical?: string
}

export const buildHead = (page: PageSeo) => {
  const url = absoluteUrl(page.path)
  const fullTitle = page.exactTitle ? page.title : `${page.title} | ${SITE_NAME}`
  const image = page.image ?? OG_IMAGE
  const imageType = image.endsWith('.png') ? 'image/png' : 'image/jpeg'
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: page.description },
      ...(page.noindex ? [{ name: 'robots', content: 'noindex, follow' }] : []),
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: page.description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: page.kind === 'blog' ? 'article' : 'website' },
      { property: 'og:image', content: image },
      { property: 'og:image:alt', content: page.title },
      { property: 'og:image:width', content: '1280' },
      { property: 'og:image:height', content: '720' },
      { property: 'og:image:type', content: imageType },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: page.description },
      { name: 'twitter:image', content: image },
      { name: 'twitter:image:alt', content: page.title },
      ...(page.published
        ? [
            { property: 'article:published_time', content: page.published },
            { property: 'article:author', content: AUTHOR_URL },
            ...(page.tags ?? []).map((tag) => ({ property: 'article:tag', content: tag })),
          ]
        : []),
      ...(page.modified && page.kind === 'blog'
        ? [{ property: 'article:modified_time', content: page.modified }]
        : []),
      {
        'script:ld+json': buildJsonLd({
          url,
          title: fullTitle,
          description: page.description,
          image,
          kind: page.kind,
          section: page.section,
          published: page.published,
          modified: page.modified,
          tags: page.tags,
        }),
      },
    ],
    links: [{ rel: 'canonical', href: page.canonical ?? url }],
  }
}

export const entryHead = (entry: ContentEntry, canonical?: string) => {
  const cover = coverFor(entry)
  const isBlogPost = entry.section === 'blog' && entry.path !== '/blog'
  const head = buildHead({
    path: entry.path,
    title: entry.title,
    description: entry.description || DEFAULT_DESCRIPTION,
    exactTitle: entry.exactTitle,
    image: cover ? `${SITE_URL}${cover}` : undefined,
    kind: isBlogPost
      ? 'blog'
      : ['guide', 'api', 'recipes', 'examples'].includes(entry.section)
        ? 'doc'
        : 'other',
    section: entry.section,
    published: isBlogPost ? entry.date : undefined,
    modified: entry.modified,
    tags: entry.tags,
    noindex: entry.noindex,
    canonical: canonical ?? entry.canonical,
  })
  // Raw Markdown copy written by scripts/postbuild.mjs, for agents.
  const markdown = { rel: 'alternate', type: 'text/markdown', href: `${SITE_URL}${entry.path}.md` }
  return { ...head, links: [...head.links, markdown] }
}

export const homeHead = () =>
  buildHead({
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    exactTitle: true,
    kind: 'other',
  })
