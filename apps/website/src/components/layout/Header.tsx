import { Link, useRouterState } from '@tanstack/react-router'
import { ExternalLink, Menu } from 'lucide-react'
import { useState } from 'react'
import { GlassBadge } from '@/components/liquid-glass'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { withBase } from '@/lib/content'
import { linkMatches } from '@/lib/framework'
import { useFramework } from '@/lib/framework'
import { nav, SITE_NAME, SITE_URL, type NavItem } from '@/site.config'
import { FrameworkPicker } from './FrameworkPicker'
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

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false)
  const { framework } = useFramework()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const visible = nav.filter((item) => !item.link || linkMatches(strip(item.link), framework))
  const linkClass =
    'rounded-full px-3 py-1.5 text-sm text-muted-foreground transition hover:text-foreground'

  return (
    <header className="sticky top-3 z-40 mx-auto mt-3 flex w-[min(1200px,calc(100%-1.5rem))] items-center gap-3 rounded-full border border-border bg-background/60 px-3 py-2 shadow-lg shadow-black/30 backdrop-blur-xl">
      <Link to="/" className="flex items-center gap-2 pl-1 font-semibold tracking-tight">
        <img
          src={withBase('/images/logo.jpg')}
          alt=""
          className="size-8 rounded-full border border-primary/50 object-cover"
        />
        <span className="hidden sm:inline">{SITE_NAME}</span>
      </Link>
      <GlassBadge className="hidden lg:inline-flex">v2</GlassBadge>

      <nav className="ml-2 hidden items-center gap-0.5 md:flex" aria-label="Main">
        {visible.map((item) =>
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
        <div className="hidden lg:block">
          <FrameworkPicker />
        </div>
        <Sheet>
          <SheetTrigger
            className="rounded-full border border-border p-2 md:hidden"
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
              <div className="pt-3">
                <FrameworkPicker />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
