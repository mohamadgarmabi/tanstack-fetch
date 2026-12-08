import { useNavigate } from '@tanstack/react-router'
import { FileText, Hash, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { entries } from '@/lib/content'

const SECTION_LABEL: Record<string, string> = {
  guide: 'Guide',
  api: 'API',
  recipes: 'Recipes',
  examples: 'Examples',
  blog: 'Blog',
  docs: 'Docs',
  author: 'About',
  packages: 'Packages',
}

const score = (terms: string[], text: string, weight: number) =>
  terms.every((t) => text.includes(t)) ? weight : 0

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length)
      return entries
        .filter((e) => !e.hidden && ['guide', 'api'].includes(e.section))
        .slice(0, 12)
        .map((entry) => ({ entry, heading: undefined as string | undefined }))
    return entries
      .filter((entry) => !entry.hidden)
      .map((entry) => {
        const heading = entry.headings.find((h: string) =>
          terms.every((t) => h.toLowerCase().includes(t)),
        )
        const s =
          score(terms, entry.title.toLowerCase(), 100) +
          (heading ? 40 : 0) +
          score(terms, entry.description.toLowerCase(), 20) +
          score(terms, entry.excerpt.toLowerCase(), 5)
        return { entry, heading, s }
      })
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 20)
  }, [query])

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search documentation"
      description="Search guides, API reference, recipes and blog posts"
    >
      <CommandInput placeholder="Search docs…" value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup>
          {results.map(({ entry, heading }) => (
            <CommandItem
              key={entry.path + (heading ?? '')}
              value={`${entry.path} ${heading ?? ''} ${entry.title}`}
              onSelect={() => {
                onOpenChange(false)
                void navigate({ to: entry.path })
              }}
            >
              {heading ? <Hash className="size-4" /> : <FileText className="size-4" />}
              <div className="flex min-w-0 flex-col">
                <span className="truncate">{heading ?? entry.title}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {SECTION_LABEL[entry.section] ?? entry.section}
                  {heading ? ` › ${entry.title}` : ''}
                </span>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}

export function SearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Search docs"
      className="flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-sm text-muted-foreground transition hover:border-input hover:text-foreground sm:w-56"
    >
      <Search className="size-4" />
      <span className="hidden sm:inline">Search docs…</span>
      <kbd className="ml-auto hidden rounded border border-border bg-background px-1.5 font-mono text-[10px] sm:inline">
        ⌘K
      </kbd>
    </button>
  )
}
