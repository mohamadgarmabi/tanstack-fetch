import { existsSync } from 'node:fs'
import { join } from 'node:path'
import rehypeShiki from '@shikijs/rehype'
import matter from 'gray-matter'
import type { Element, Root } from 'hast'
import { toString } from 'hast-util-to-string'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

/** Vue demo components that pages embed as `<Name />`; lower-cased by the HTML parser. */
export const DEMO_TAGS = [
  'NpmPackages',
  'NpmDownloadBadges',
  'HomePackagesLink',
  'HomeIntro',
  'StatusPlayground',
  'LiveQueryDemo',
  'ReactQueryDemo',
  'NextSsrDemo',
  'UploadDemo',
  'SseDemo',
  'SseResumeDemo',
  'RealtimeDemo',
  'UseSseDemo',
  'DevtoolsDemo',
  'InstallTabs',
  'PackagesFeatured',
  'BlogIndex',
]

const TITLES: Record<string, string> = {
  tip: 'TIP',
  warning: 'WARNING',
  info: 'INFO',
  danger: 'DANGER',
}
const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/**
 * VitePress `::: tip Title` / `:::: framework react` / `::: code-group` containers → plain
 * `<div data-container>` wrappers (matched by colon count), and self-closing demo tags → paired tags.
 */
export const preprocess = (source: string) => {
  const out: string[] = []
  const stack: number[] = []
  let fence: string | null = null
  const demo = new RegExp(`<(${DEMO_TAGS.join('|')})([^<>]*?)\\s*/>`, 'g')

  for (const line of source.split('\n')) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1]
      else if (fenceMatch[1].startsWith(fence[0]) && fenceMatch[1].length >= fence.length)
        fence = null
      out.push(line)
      continue
    }
    if (fence) {
      out.push(line)
      continue
    }

    const open = line.match(/^(:{3,})\s*([a-z-]+)(?:\s+(.*?))?\s*$/)
    if (open) {
      const [, colons, type, rest = ''] = open
      stack.push(colons.length)
      const attrs =
        type === 'framework'
          ? ` data-fw="${escapeAttr(rest)}"`
          : type === 'code-group'
            ? ''
            : ` data-title="${escapeAttr(rest || TITLES[type] || type.toUpperCase())}"`
      out.push('', `<div class="vp-container" data-container="${type}"${attrs}>`, '')
      continue
    }
    if (/^:{3,}\s*$/.test(line) && stack.length) {
      stack.pop()
      out.push('', '</div>', '')
      continue
    }
    out.push(line.replace(/\s:show-totals="true"/g, '').replace(demo, '<$1$2></$1>'))
  }
  return out.join('\n')
}

export interface TocItem {
  depth: number
  id: string
  text: string
}

export interface RenderedMarkdown {
  frontmatter: Record<string, unknown>
  tree: Root
  toc: TocItem[]
  text: string
}

const isElement = (node: unknown): node is Element =>
  Boolean(node) && (node as Element).type === 'element'

/** `![alt](/images/x.png)` becomes a looping muted video when `public/images/x.mp4` exists. */
const rehypeMotionMedia = (publicDir: string) => () => (tree: Root) => {
  visit(tree, 'element', (node: Element) => {
    if (node.tagName !== 'img') return
    const src = String(node.properties?.src ?? '')
    const match = src.match(/^\/(images\/[\w.-]+)\.(png|jpe?g)$/)
    if (!match || !existsSync(join(publicDir, `${match[1]}.mp4`))) return
    const alt = String(node.properties?.alt ?? '')
    node.tagName = 'video'
    node.properties = {
      className: ['motion-media'],
      src: `/${match[1]}.mp4`,
      poster: src,
      autoPlay: true,
      loop: true,
      muted: true,
      playsInline: true,
      preload: 'metadata',
      ariaLabel: alt,
      title: alt,
    }
    node.children = []
  })
}

const DEMO_SET = new Set(DEMO_TAGS.map((tag) => tag.toLowerCase()))

/**
 * A demo tag on its own line parses as `<p><demo></demo></p>`; demos render block elements,
 * which are invalid inside `<p>` and break hydration. Unwrap those paragraphs.
 */
const rehypeUnwrapDemos = () => (tree: Root) => {
  visit(tree, 'element', (node: Element, index, parent) => {
    if (node.tagName !== 'p' || !parent || index === undefined) return
    const meaningful = node.children.filter(
      (child) => !(child.type === 'text' && !child.value.trim()),
    )
    if (!meaningful.some((child) => isElement(child) && DEMO_SET.has(child.tagName))) return
    if (!meaningful.every((child) => isElement(child) && DEMO_SET.has(child.tagName))) return
    parent.children.splice(index, 1, ...meaningful)
    return index + meaningful.length
  })
}

const rehypeToc = (toc: TocItem[]) => () => (tree: Root) => {
  visit(tree, 'element', (node: Element) => {
    const depth = /^h([23])$/.exec(node.tagName)?.[1]
    const id = node.properties?.id
    if (depth && typeof id === 'string')
      toc.push({ depth: Number(depth), id, text: toString(node).replace(/#$/, '').trim() })
  })
}

export const renderMarkdown = async (raw: string, publicDir: string): Promise<RenderedMarkdown> => {
  const { data, content } = matter(raw)
  const toc: TocItem[] = []
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeUnwrapDemos)
    .use(rehypeSlug)
    .use(rehypeMotionMedia(publicDir))
    .use(rehypeShiki, {
      theme: 'github-dark-default',
      defaultLanguage: 'text',
      fallbackLanguage: 'text',
      lazy: false,
      transformers: [
        {
          pre(node) {
            const meta = String(this.options.meta?.__raw ?? '')
            const label = meta.match(/\[([^\]]+)\]/)?.[1]
            node.properties['data-lang'] = this.options.lang
            if (label) node.properties['data-label'] = label
          },
        },
      ],
    })
    .use(rehypeToc(toc))

  const tree = (await processor.run(processor.parse(preprocess(content)))) as Root
  return { frontmatter: data, tree, toc, text: toString(tree) }
}
