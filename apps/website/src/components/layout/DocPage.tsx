import { Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Pencil } from 'lucide-react'
import { BlogIndex } from '@/components/blog/BlogIndex'
import { BlogPostHeader } from '@/components/blog/BlogPostHeader'
import { BlogRelated } from '@/components/blog/BlogRelated'
import { findPost } from '@/components/blog/blog'
import { Markdown } from '@/components/doc/markdown'
import type { ContentEntry } from '@/lib/content'
import { GITHUB_URL } from '@/site.config'
import type { RenderedMarkdown } from '../../../plugins/markdown'
import { PageActions } from './PageActions'
import { flatLinks, Sidebar, sidebarFor } from './Sidebar'
import { Toc } from './Toc'

export function DocPage({ entry, page }: { entry: ContentEntry; page: RenderedMarkdown }) {
  const groups = sidebarFor(entry.path)
  const post = entry.section === 'blog' && entry.path !== '/blog' ? findPost(entry.path) : undefined
  const isBlogIndex = entry.path === '/blog'
  const links = groups ? flatLinks(groups) : []
  const index = links.findIndex((l) => l.link === entry.path)
  const prev = index > 0 ? links[index - 1] : undefined
  const next = index >= 0 ? links[index + 1] : undefined

  return (
    <div className="mx-auto flex w-[min(1400px,100%-2rem)] gap-10 pt-10">
      {groups && (
        <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto pr-2 lg:block">
          <Sidebar groups={groups} current={entry.path} />
        </aside>
      )}
      <main id="main" className="min-w-0 flex-1">
        {post && <BlogPostHeader post={post} />}
        {!isBlogIndex && (
          <div className="mx-auto max-w-3xl">
            <PageActions path={entry.path} />
          </div>
        )}
        <article className={isBlogIndex ? '' : 'doc mx-auto max-w-3xl'}>
          {isBlogIndex ? <BlogIndex /> : <Markdown tree={page.tree} />}
        </article>
        {post && <BlogRelated post={post} />}
        {!isBlogIndex && (
          <footer className="mx-auto mt-12 max-w-3xl border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <a
                className="inline-flex items-center gap-1.5 hover:text-foreground"
                href={`${GITHUB_URL}/edit/main/apps/website/content/${entry.file}`}
                target="_blank"
                rel="noreferrer"
              >
                <Pencil className="size-3.5" /> Edit this page
              </a>
              {entry.modified && <span>Last updated {entry.modified}</span>}
            </div>
            {(prev || next) && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {prev ? (
                  <Link
                    to={prev.link}
                    className="rounded-xl border border-border p-4 hover:border-primary/60"
                  >
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ArrowLeft className="size-3" /> Previous
                    </span>
                    <span className="font-medium">{prev.text}</span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link
                    to={next.link}
                    className="rounded-xl border border-border p-4 text-right hover:border-primary/60"
                  >
                    <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                      Next <ArrowRight className="size-3" />
                    </span>
                    <span className="font-medium">{next.text}</span>
                  </Link>
                )}
              </div>
            )}
          </footer>
        )}
      </main>
      {!isBlogIndex && (
        <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-56 shrink-0 overflow-y-auto xl:block">
          <Toc items={page.toc} />
        </aside>
      )}
    </div>
  )
}
