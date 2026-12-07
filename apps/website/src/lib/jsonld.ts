import {
  AUTHOR_EMAIL,
  AUTHOR_NAME,
  AUTHOR_URL,
  GITHUB_PROFILE_URL,
  GITHUB_URL,
  LINKEDIN_URL,
  NPM_URL,
  SITE_NAME,
  SITE_URL,
} from '@/site.config'
import pkg from '../../../../packages/tanstack-fetch/package.json'

const PACKAGE_VERSION = String(pkg.version)
export const DEFAULT_DESCRIPTION =
  'The fetch client that speaks queryFn: returns data, throws typed errors, respects AbortSignal. Tiny core; SSR, SSE, WebSocket and React, Vue, Solid, Angular, Svelte adapters are optional.'

export type JsonLdPage = {
  url: string
  title: string
  description: string
  image: string
  /** `blog` → BlogPosting, `doc` → TechArticle, otherwise only WebPage. */
  kind: 'blog' | 'doc' | 'other'
  section?: string
  published?: string
  modified?: string
  tags?: string[]
}

export const SECTION_NAMES: Record<string, string> = {
  guide: 'Guide',
  api: 'API reference',
  recipes: 'Recipes',
  examples: 'Examples',
  blog: 'Blog',
  docs: 'Documentation',
}

export const buildJsonLd = (page: JsonLdPage) => {
  const { url: pageUrl, title, description } = page
  const sectionName = page.section && SECTION_NAMES[page.section]
  const crumbs = [
    { name: SITE_NAME, url: `${SITE_URL}/` },
    ...(sectionName && page.section !== 'docs'
      ? [{ name: sectionName, url: `${SITE_URL}/${page.section === 'blog' ? 'blog/' : 'docs'}` }]
      : []),
    ...(pageUrl === `${SITE_URL}/` ? [] : [{ name: title.replace(/\s+\|.*$/, ''), url: pageUrl }]),
  ]
  const article =
    page.kind === 'other'
      ? []
      : [
          {
            '@type': page.kind === 'blog' ? 'BlogPosting' : 'TechArticle',
            '@id': `${pageUrl}#article`,
            headline: title.replace(/\s+\|.*$/, '').slice(0, 110),
            description,
            image: page.image,
            url: pageUrl,
            mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
            author: { '@id': `${SITE_URL}/#person` },
            publisher: { '@id': `${SITE_URL}/#person` },
            about: { '@id': `${SITE_URL}/#software` },
            ...(page.published ? { datePublished: page.published } : {}),
            ...(page.modified ? { dateModified: page.modified } : {}),
            ...(page.tags?.length ? { keywords: page.tags.join(', ') } : {}),
            ...(sectionName ? { articleSection: sectionName } : {}),
            isAccessibleForFree: true,
            inLanguage: 'en-US',
          },
        ]
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      publisher: { '@id': `${SITE_URL}/#person` },
      inLanguage: 'en-US',
    },
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: title,
      description,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      primaryImageOfPage: { '@type': 'ImageObject', url: page.image },
      ...(page.modified ? { dateModified: page.modified } : {}),
      about: { '@id': `${SITE_URL}/#software` },
      author: { '@id': `${SITE_URL}/#person` },
      creator: { '@id': `${SITE_URL}/#person` },
      inLanguage: 'en-US',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#software`,
      name: SITE_NAME,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any',
      description: DEFAULT_DESCRIPTION,
      url: `${SITE_URL}/`,
      downloadUrl: NPM_URL,
      softwareVersion: PACKAGE_VERSION,
      license: 'https://opensource.org/licenses/MIT',
      codeRepository: GITHUB_URL,
      programmingLanguage: ['TypeScript', 'JavaScript'],
      author: { '@id': `${SITE_URL}/#person` },
      creator: { '@id': `${SITE_URL}/#person` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: AUTHOR_NAME,
      url: AUTHOR_URL,
      email: AUTHOR_EMAIL,
      jobTitle: 'Software Engineer',
      sameAs: [GITHUB_PROFILE_URL, LINKEDIN_URL, NPM_URL, AUTHOR_URL],
    },
  ]

  graph.push(
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    },
    ...article,
  )

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  }
}
