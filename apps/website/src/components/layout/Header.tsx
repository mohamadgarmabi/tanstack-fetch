import { Link, useRouterState } from '@tanstack/react-router'
import { Download, ExternalLink, Menu, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { normalizePath, withBase } from '@/lib/content'
import { useGithubStars } from '@/lib/queries/github'
import { formatCount, useNpmPackageStats } from '@/lib/queries/npm'
import { GITHUB_URL, nav, NPM_URL, SITE_NAME, SITE_URL, type NavItem } from '@/site.config'
import { SearchDialog, SearchTrigger } from './SearchDialog'
import { Sidebar, sidebarFor } from './Sidebar'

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

/**
 * GitHub stars and npm downloads: build-time snapshot first, live numbers in the browser.
 * `compact` is the phone header (icon + number); `block` is the full-width pair in the drawer.
 */
function RepoStats({ variant = 'inline' }: { variant?: 'inline' | 'block' }) {
  const { stars } = useGithubStars()
  const { pkg } = useNpmPackageStats('tanstack-fetch')
  const starsLabel = stars === null ? 'GitHub' : `${formatCount(stars)} stars on GitHub`
  const npmLabel = `${formatCount(pkg.weekly)}/week npm downloads`

  if (variant === 'block') {
    const blockClass =
      'flex h-10 flex-1 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 text-sm tabular-nums text-muted-foreground transition hover:border-input hover:text-foreground'
    return (
      <div className="flex gap-2">
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          className={blockClass}
          aria-label={starsLabel}
        >
          <Star className="size-4" aria-hidden="true" />
          {stars === null ? 'GitHub' : `${formatCount(stars)} stars`}
        </a>
        <a
          href={NPM_URL}
          target="_blank"
          rel="noreferrer"
          className={blockClass}
          aria-label={npmLabel}
        >
          <Download className="size-4" aria-hidden="true" />
          {formatCount(pkg.weekly)}/wk
        </a>
      </div>
    )
  }

  const statClass =
    'inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2 text-xs tabular-nums text-muted-foreground transition hover:border-input hover:text-foreground sm:px-2.5'
  return (
    <div className="flex items-center gap-1.5">
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noreferrer"
        className={statClass}
        aria-label={starsLabel}
      >
        <Star className="size-3.5" aria-hidden="true" />
        {stars === null ? <span className="hidden sm:inline">GitHub</span> : formatCount(stars)}
        {stars !== null && <span className="hidden sm:inline">stars</span>}
      </a>
      <a
        href={NPM_URL}
        target="_blank"
        rel="noreferrer"
        className={statClass}
        aria-label={npmLabel}
      >
        <Download className="size-3.5" aria-hidden="true" />
        {formatCount(pkg.weekly)}
        <span className="hidden sm:inline">/week</span>
      </a>
    </div>
  )
}

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const sectionNav = sidebarFor(pathname)

  // Any navigation (menu link, sidebar link, search result, back button) closes open overlays.
  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [pathname])

  // Only one overlay at a time: opening search closes the drawer.
  const openSearch = () => {
    setMenuOpen(false)
    setSearchOpen(true)
  }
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
          <SearchTrigger onClick={openSearch} />
          <RepoStats />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className="rounded-md border border-border p-2 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 overflow-y-auto">
              <SheetTitle className="px-4 pt-4">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <div className="px-4 pt-4">
                <RepoStats variant="block" />
              </div>
              {/* Clicking the active link does not change the path, so close explicitly too. */}
              <nav
                className="flex flex-col gap-1 p-4"
                aria-label="Mobile"
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest('a')) setMenuOpen(false)
                }}
              >
                {nav
                  .flatMap((item) => item.items ?? [item])
                  .map((item) => (
                    <NavLink
                      key={item.text}
                      item={item}
                      className="rounded-md px-3 py-2.5 text-sm hover:bg-accent"
                    />
                  ))}
              </nav>
              {sectionNav && (
                <div
                  className="border-t border-border p-4 lg:hidden"
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest('a')) setMenuOpen(false)
                  }}
                >
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    In this section
                  </p>
                  <Sidebar groups={sectionNav} current={normalizePath(pathname)} />
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
