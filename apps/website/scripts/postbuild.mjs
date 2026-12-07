import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = join(fileURLToPath(import.meta.url), '..')
const dist = join(__dirname, '..', 'dist', 'client')
const publicDir = join(__dirname, '..', 'public')

// (a) generate feed.xml (RSS 2.0 from content/blog frontmatter)
const contentDir = join(__dirname, '..', 'content')
const blogDir = join(contentDir, 'blog')

function getBlogPosts() {
  const posts = []
  if (!statSync(blogDir).isDirectory()) return posts

  const files = readdirSync(blogDir).filter((f) => f.endsWith('.md'))
  for (const file of files) {
    const content = readFileSync(join(blogDir, file), 'utf8')
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/)
    if (!frontmatterMatch) continue

    const fm = {}
    frontmatterMatch[1].split('\n').forEach((line) => {
      const [key, ...rest] = line.split(':')
      if (key && rest.length) fm[key.trim()] = rest.join(':').trim()
    })

    if (fm.hidden || fm.noindex) continue

    posts.push({
      title: fm.title,
      description: fm.description,
      date: fm.date,
      href: `/blog/${file.replace('.md', '')}`,
      author: fm.author ?? 'Mohammad Garmabi',
    })
  }

  return posts.sort((a, b) => new Date(b.date) - new Date(a.date))
}

function generateFeed() {
  const posts = getBlogPosts()
  const siteUrl = 'https://mohamadgarmabi.github.io/tanstack-fetch'
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>tanstack-fetch blog</title>
    <link>${siteUrl}/blog/</link>
    <description>Typed fetch for TanStack Query. Built in the open by Mohammad Garmabi.</description>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml" />
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${posts
      .map(
        (post) => `
    <item>
      <title>${post.title}</title>
      <link>${siteUrl}${post.href}</link>
      <guid isPermaLink="true">${siteUrl}${post.href}</guid>
      <description>${post.description ?? ''}</description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <author>${post.author}</author>
    </item>`,
      )
      .join('')}
  </channel>
</rss>`
  writeFileSync(join(dist, 'feed.xml'), feed)
  console.log('Generated feed.xml')
}

// (b) copy sitemap.xml -> sitemap-pages.xml
function copySitemap() {
  const sitemapSrc = join(dist, 'sitemap.xml')
  const sitemapDst = join(dist, 'sitemap-pages.xml')
  if (statSync(sitemapSrc).isFile()) {
    copyFileSync(sitemapSrc, sitemapDst)
    console.log('Copied sitemap.xml -> sitemap-pages.xml')
  } else {
    console.warn('sitemap.xml not found')
  }
}

// (c) 404.html: the prerendered not-found page (/404), which GitHub Pages serves for unknown URLs
function create404() {
  const notFoundDir = join(dist, '404')
  const notFoundSrc = join(notFoundDir, 'index.html')
  if (!existsSync(notFoundSrc)) {
    throw new Error('dist/client/404/index.html missing: is /404 in the prerender pages?')
  }
  // Hydrate at the prerendered /404 URL, whatever address GitHub Pages served this file for;
  // the /404 route restores the original address after hydration.
  const base = '/tanstack-fetch'
  const swap = `<script>(function(){var t='${base}/404';if(location.pathname.replace(/\\/$/,'')===t)return;window.__notFoundUrl=location.pathname+location.search+location.hash;history.replaceState(history.state,'',t)})()</script>`
  const html = readFileSync(notFoundSrc, 'utf8')
  if (!html.includes('<head>')) throw new Error('404 page has no <head>')
  writeFileSync(join(dist, '404.html'), html.replace('<head>', `<head>${swap}`))
  rmSync(notFoundDir, { recursive: true })
  console.log('Created 404.html from the prerendered not-found page')
}

// (d) ensure robots.txt, llms.txt, llms-full.txt, humans.txt, skills/, ai/, agents.json, AGENTS.md are in dist/client
function copyStaticFiles() {
  const files = ['robots.txt', 'llms.txt', 'llms-full.txt', 'humans.txt', 'AGENTS.md']
  for (const file of files) {
    const src = join(publicDir, file)
    const dst = join(dist, file)
    if (statSync(src).isFile()) {
      copyFileSync(src, dst)
      console.log(`Copied ${file}`)
    } else {
      console.warn(`${file} not found in public/`)
    }
  }

  // skills/
  const skillsSrc = join(publicDir, 'skills')
  const skillsDst = join(dist, 'skills')
  if (statSync(skillsSrc).isDirectory()) {
    rmSync(skillsDst, { recursive: true, force: true })
    mkdirSync(skillsDst, { recursive: true })
    copyDir(skillsSrc, skillsDst)
    console.log('Copied skills/')
  }

  // ai/
  const aiSrc = join(publicDir, 'ai')
  const aiDst = join(dist, 'ai')
  if (statSync(aiSrc).isDirectory()) {
    rmSync(aiDst, { recursive: true, force: true })
    mkdirSync(aiDst, { recursive: true })
    copyDir(aiSrc, aiDst)
    console.log('Copied ai/')
  }

  // agents.json
  const agentsSrc = join(publicDir, 'agents.json')
  const agentsDst = join(dist, 'agents.json')
  if (statSync(agentsSrc).isFile()) {
    copyFileSync(agentsSrc, agentsDst)
    console.log('Copied agents.json')
  }
}

function copyDir(src, dst) {
  for (const entry of readdirSync(src)) {
    const srcEntry = join(src, entry)
    const dstEntry = join(dst, entry)
    if (statSync(srcEntry).isDirectory()) {
      mkdirSync(dstEntry, { recursive: true })
      copyDir(srcEntry, dstEntry)
    } else {
      copyFileSync(srcEntry, dstEntry)
    }
  }
}

/** Every page as raw Markdown at `<route>.md` (e.g. /guide/react.md), for agents and "Copy as Markdown". */
function copyMarkdownPages(dir = contentDir) {
  let count = 0
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      count += copyMarkdownPages(full)
      continue
    }
    if (!name.endsWith('.md')) continue
    // Same mapping as plugins/content.ts toRoutePath: guide/index.md -> guide.md
    const route = full
      .slice(contentDir.length + 1)
      .replace(/\.md$/, '')
      .replace(/(^|\/)index$/, '')
    if (!route) continue
    const out = join(dist, `${route}.md`)
    mkdirSync(join(out, '..'), { recursive: true })
    copyFileSync(full, out)
    count += 1
  }
  if (dir === contentDir) console.log(`Copied ${count} pages as .md`)
  return count
}

generateFeed()
copyMarkdownPages()
copySitemap()
create404()
copyStaticFiles()
console.log('postbuild done')
