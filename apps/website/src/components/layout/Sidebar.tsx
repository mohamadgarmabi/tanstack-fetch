import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { linkMatches, useFramework } from '@/lib/framework'
import { normalizePath } from '@/lib/content'
import { cn } from '@/lib/utils'
import { sidebar, type SidebarItem } from '@/site.config'

export const sidebarFor = (path: string): SidebarItem[] | undefined => {
  const key = Object.keys(sidebar).find(
    (prefix) => path === prefix.replace(/\/$/, '') || path.startsWith(prefix),
  )
  return key ? sidebar[key] : undefined
}

/** Flat, framework-filtered list of links for prev/next. */
export const flatLinks = (groups: SidebarItem[], framework: Parameters<typeof linkMatches>[1]) => {
  const seen = new Set<string>()
  const out: { text: string; link: string }[] = []
  const walk = (items: SidebarItem[]) => {
    for (const item of items) {
      if (item.link && !seen.has(normalizePath(item.link)) && linkMatches(item.link, framework)) {
        seen.add(normalizePath(item.link))
        out.push({ text: item.text, link: normalizePath(item.link) })
      }
      if (item.items) walk(item.items)
    }
  }
  walk(groups)
  return out
}

function Group({
  group,
  current,
  framework,
}: {
  group: SidebarItem
  current: string
  framework: Parameters<typeof linkMatches>[1]
}) {
  const containsCurrent = group.items?.some((i) => i.link && normalizePath(i.link) === current)
  const [open, setOpen] = useState(!group.collapsed || Boolean(containsCurrent))
  const items = (group.items ?? []).filter((i) => !i.link || linkMatches(i.link, framework))
  if (!items.length) return null
  return (
    <div className="mb-5">
      <button
        type="button"
        className="mb-1 flex w-full items-center justify-between px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {group.text}
        <ChevronRight className={cn('size-3.5 transition', open && 'rotate-90')} />
      </button>
      {open && (
        <ul className="space-y-0.5 border-l border-border">
          {items.map((item) => {
            const active = item.link && normalizePath(item.link) === current
            return (
              <li key={item.text + item.link}>
                <Link
                  to={normalizePath(item.link ?? '/')}
                  className={cn(
                    '-ml-px block border-l px-3 py-1 text-sm transition',
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.text}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function Sidebar({ groups, current }: { groups: SidebarItem[]; current: string }) {
  const { framework } = useFramework()
  return (
    <nav aria-label="Sidebar" className="text-sm">
      {groups.map((group) => (
        <Group key={group.text} group={group} current={current} framework={framework} />
      ))}
    </nav>
  )
}
