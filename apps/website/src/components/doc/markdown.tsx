import { Link, useRouterState } from '@tanstack/react-router'
import type { Root } from 'hast'
import { toJsxRuntime } from 'hast-util-to-jsx-runtime'
import { Children, isValidElement, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { Check, Copy, Info, Lightbulb, TriangleAlert, OctagonAlert } from 'lucide-react'
import { demoComponents } from '@/components/demos'
import { useFramework, matchesSelection } from '@/lib/framework'
import { getEntry, hasEntry, withBase } from '@/lib/content'
import { cn } from '@/lib/utils'

const splitHref = (href: string) => {
  const match = href.match(/^([^?#]*)([?#].*)?$/)
  return { path: match?.[1] ?? href, rest: match?.[2] ?? '' }
}

const resolveRelative = (href: string, current: string) => {
  const entry = getEntry(current)
  const dir = entry?.file.endsWith('index.md') ? `${current.replace(/\/$/, '')}/` : current.slice(0, current.lastIndexOf('/') + 1)
  const url = new URL(href, `http://x${dir}`)
  return `${url.pathname.replace(/\.md$/, '')}${url.search}${url.hash}`
}

function DocLink({ href: rawHref = '', children, node: _node, ...props }: ComponentProps<'a'> & { node?: unknown }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const href = /^\.{1,2}\//.test(rawHref) ? resolveRelative(rawHref, pathname) : rawHref
  if (/^(https?:|mailto:|tel:)/.test(href)) {
    const external = href.startsWith('http')
    return (
      <a href={href} {...props} {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>
        {children}
      </a>
    )
  }
  if (href.startsWith('#')) return <a href={href} {...props}>{children}</a>
  if (href.startsWith('/')) {
    const { path, rest } = splitHref(href)
    if (hasEntry(path)) {
      return (
        <Link to={path} hash={rest.startsWith('#') ? rest.slice(1) : undefined} {...(props as object)}>
          {children}
        </Link>
      )
    }
    return <a href={withBase(href)} {...props}>{children}</a>
  }
  return <a href={href} {...props}>{children}</a>
}

function DocImage({ src = '', node: _node, ...props }: ComponentProps<'img'> & { node?: unknown }) {
  return <img src={typeof src === 'string' ? withBase(src) : src} loading="lazy" {...props} />
}

function DocVideo({ src = '', poster, node: _node, ...props }: ComponentProps<'video'> & { node?: unknown }) {
  return <video {...props} src={withBase(String(src))} poster={poster ? withBase(String(poster)) : undefined} />
}

function CopyButton({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label="Copy code"
      className="absolute right-2 top-2 rounded-md border border-border bg-card/80 p-1.5 text-muted-foreground opacity-0 backdrop-blur transition hover:text-foreground group-hover/code:opacity-100 focus-visible:opacity-100"
      onClick={async () => {
        await navigator.clipboard.writeText(target.current?.innerText ?? '')
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  )
}

function Pre({ children, node: _node, className, ...props }: ComponentProps<'pre'> & { node?: unknown }) {
  const ref = useRef<HTMLPreElement>(null)
  const lang = (props as Record<string, string>)['data-lang']
  return (
    <div className="group/code relative">
      {lang && lang !== 'text' && (
        <span className="pointer-events-none absolute right-3 top-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/60 group-hover/code:opacity-0">
          {lang}
        </span>
      )}
      <pre ref={ref} className={cn("doc-pre", className)} {...props}>
        {children}
      </pre>
      <CopyButton target={ref} />
    </div>
  )
}

const CALLOUTS = {
  tip: { icon: Lightbulb, tone: 'border-primary/40 bg-primary/10' },
  info: { icon: Info, tone: 'border-sky-500/40 bg-sky-500/10' },
  warning: { icon: TriangleAlert, tone: 'border-amber-500/40 bg-amber-500/10' },
  danger: { icon: OctagonAlert, tone: 'border-red-500/40 bg-red-500/10' },
} as const

function CodeGroup({ children }: { children?: ReactNode }) {
  const panes = Children.toArray(children).filter(isValidElement) as ReactElement<Record<string, unknown>>[]
  const [active, setActive] = useState(0)
  return (
    <div className="my-5 overflow-hidden rounded-xl border border-border bg-[#0d1117]">
      <div role="tablist" className="flex gap-1 border-b border-border px-3 pt-2">
        {panes.map((pane, index) => (
          <button
            key={index}
            role="tab"
            aria-selected={active === index}
            onClick={() => setActive(index)}
            className={cn(
              'rounded-t-md px-3 py-1.5 text-xs font-medium transition',
              active === index ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {String(pane.props['data-label'] ?? `Tab ${index + 1}`)}
          </button>
        ))}
      </div>
      <div className="[&_.doc-pre]:my-0 [&_.doc-pre]:rounded-none [&_.doc-pre]:border-0">{panes[active]}</div>
    </div>
  )
}

function FrameworkSection({ fw, children }: { fw: string; children?: ReactNode }) {
  const { framework } = useFramework()
  return (
    <div className="fw-section" data-fw={fw} hidden={!matchesSelection(fw, framework)}>
      {children}
    </div>
  )
}

function DocDiv({ node: _node, children, ...props }: ComponentProps<'div'> & { node?: unknown }) {
  const kind = (props as Record<string, string>)['data-container']
  if (kind === 'code-group') return <CodeGroup>{children}</CodeGroup>
  if (kind === 'framework') return <FrameworkSection fw={(props as Record<string, string>)['data-fw']}>{children}</FrameworkSection>
  if (kind && kind in CALLOUTS) {
    const { icon: Icon, tone } = CALLOUTS[kind as keyof typeof CALLOUTS]
    const title = (props as Record<string, string>)['data-title']
    return (
      <div className={cn('my-5 rounded-xl border px-4 py-3 text-sm', tone)}>
        <p className="mb-1 flex items-center gap-2 font-semibold tracking-wide">
          <Icon className="size-4" />
          {title}
        </p>
        <div className="callout-body">{children}</div>
      </div>
    )
  }
  if (kind === 'details') return <details className="my-5 rounded-xl border border-border p-4">{children}</details>
  return <div {...props}>{children}</div>
}

function DocTable({ node: _node, ...props }: ComponentProps<'table'> & { node?: unknown }) {
  return (
    <div className="my-5 overflow-x-auto rounded-xl border border-border">
      <table {...props} />
    </div>
  )
}

const components = {
  a: DocLink,
  img: DocImage,
  video: DocVideo,
  pre: Pre,
  div: DocDiv,
  table: DocTable,
  ...demoComponents,
}

export function Markdown({ tree }: { tree: Root }) {
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    passKeys: true,
    ignoreInvalidStyle: true,
    components: components as never,
  }) as ReactElement
}
