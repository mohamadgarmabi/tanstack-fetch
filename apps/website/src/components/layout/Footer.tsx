import { withBase } from '@/lib/content'
import { AUTHOR_URL, footerColumns, LINKEDIN_URL } from '@/components/home/home.content'
import { AUTHOR_NAME } from '@/site.config'

const toHref = (href: string) => (href.startsWith('http') ? href : withBase(href))

/** One footer on every page; the "For AI agents" column lists the machine-readable entry points. */
export function Footer() {
  return (
    <footer className="mt-24 border-t border-border text-sm">
      <div className="mx-auto grid w-[min(1200px,100%-2.5rem)] gap-10 py-14 lg:grid-cols-[1.2fr_4fr]">
        <div className="space-y-2">
          <p className="font-semibold text-foreground">tanstack-fetch</p>
          <p className="max-w-64 text-muted-foreground">
            Typed fetch for TanStack Query. Built in the open by {AUTHOR_NAME}.
          </p>
          <p className="text-muted-foreground">Not an official TanStack package.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
                {column.title}
              </h2>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={toHref(link.href)}
                      className="text-muted-foreground transition hover:text-primary"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-[min(1200px,100%-2.5rem)] flex-wrap justify-between gap-3 py-6 text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {AUTHOR_NAME} · MIT License
          </p>
          <p className="flex gap-4">
            <a href={AUTHOR_URL} target="_blank" rel="noopener" className="hover:text-foreground">
              GitHub
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener" className="hover:text-foreground">
              LinkedIn
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
