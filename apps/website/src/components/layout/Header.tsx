import { Link, useRouterState } from '@tanstack/react-router'
import { Download, ExternalLink, Menu, Star } from 'lucide-react'
import { useState } from 'react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { withBase } from '@/lib/content'
import { useGithubStars } from '@/lib/queries/github'
import { formatCount, useNpmPackageStats } from '@/lib/queries/npm'
import { GITHUB_URL, nav, NPM_URL, SITE_NAME, SITE_URL, type NavItem } from '@/site.config'
import { SearchDialog, SearchTrigger } from './SearchDialog'

const isExternal = (link: string) => /^https?:/.test(link)

const strip = (link: string) => link.replace(SITE_URL, '')

function NavLink({ item, className }: { item: NavItem; className?: string }) {
  const link = item.link ?? '#'
  if (isExternal(link) && !link.startsWith(SITE_URL)) {
    return (
      <a href={link} target="_blank" rel="noreferrer" className={className}>
        {item.text}
        <ExternalLink className="ml-1 inline size-3 opacity-60" />
      </a>
    )
  }
  if (link.startsWith(SITE_URL) && /\.\w+$/.test(link))
    return (
      <a href={link} className={className}>
        {item.text}
      </a>
    )
  return (
    <Link to={strip(link)} className={className} activeProps={{ className: 'text-foreground' }}>
      {item.text}
    </Link>
  )
}

/** GitHub stars and npm downloads: build-time snapshot first, live numbers in the browser. */
function RepoStats() {
  const { stars } = useGithubStars()
  const { pkg } = useNpmPackageStats('tanstack-fetch')
  const statClass =
    'inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs tabular-nums text-muted-foreground transition hover:border-input hover:text-foreground'
  return (
    <div className="hidden items-center gap-1.5 sm:flex">
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noreferrer"
        className={statClass}
        aria-label={stars === null ? 'GitHub' : `${formatCount(stars)} stars on GitHub`}
      >
        <Star className="size-3.5" aria-hidden="true" />
        {stars === null ? 'GitHub' : `${formatCount(stars)} stars`}
      </a>
      <a
        href={NPM_URL}
        target="_blank"
        rel="noreferrer"
        className={statClass}
        aria-label={`${formatCount(pkg.weekly)}/week npm downloads`}
      >
        <Download className="size-3.5" aria-hidden="true" />
        {formatCount(pkg.weekly)}/week
      </a>
    </div>
  )
}

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const linkClass =
    'rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition hover:text-foreground'

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="flex h-16 w-full items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 pl-1 font-semibold tracking-tight">
          <img
            src={withBase('/images/logo.jpg')}
            alt=""
            className="size-7 rounded-md object-cover"
          />
          <span className="hidden sm:inline">{SITE_NAME}</span>
        </Link>

        <nav className="ml-2 hidden items-center gap-0.5 md:flex" aria-label="Main">
          {nav.map((item) =>
            item.items ? (
              <DropdownMenu key={item.text}>
                <DropdownMenuTrigger className={linkClass}>{item.text}</DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {item.items.map((sub) => (
                    <DropdownMenuItem key={sub.text} asChild>
                      <NavLink item={sub} className="cursor-pointer" />
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <NavLink key={item.text} item={item} className={linkClass} />
            ),
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchTrigger onClick={() => setSearchOpen(true)} />
          <RepoStats />
          <Sheet>
            <SheetTrigger
              className="rounded-md border border-border p-2 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 overflow-y-auto">
              <SheetTitle className="px-4 pt-4">Menu</SheetTitle>
              <div className="flex flex-col gap-1 p-4" data-path={pathname}>
                {nav
                  .flatMap((item) => item.items ?? [item])
                  .map((item) => (
                    <NavLink
                      key={item.text}
                      item={item}
                      className="rounded-md px-2 py-2 text-sm hover:bg-accent"
                    />
                  ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
