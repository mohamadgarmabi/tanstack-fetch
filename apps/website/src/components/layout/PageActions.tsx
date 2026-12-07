import { Check, Copy, FileText } from 'lucide-react'
import { useState } from 'react'
import { withBase } from '@/lib/content'

const buttonClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition hover:border-foreground/30 hover:text-foreground'

/** "Copy as Markdown" and the raw .md link (scripts/postbuild.mjs writes `<path>.md`). */
export function PageActions({ path }: { path: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const mdUrl = withBase(`${path}.md`)

  const copy = async () => {
    try {
      const response = await fetch(mdUrl)
      if (!response.ok) throw new Error(String(response.status))
      await navigator.clipboard.writeText(await response.text())
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    window.setTimeout(() => setStatus('idle'), 2000)
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <button type="button" className={buttonClass} onClick={copy}>
        {status === 'copied' ? (
          <Check className="size-3.5" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        {status === 'copied'
          ? 'Copied'
          : status === 'failed'
            ? "Couldn't copy, use View .md"
            : 'Copy as Markdown'}
      </button>
      <a className={buttonClass} href={mdUrl} target="_blank" rel="noreferrer">
        <FileText className="size-3.5" aria-hidden="true" />
        View .md
      </a>
      <span className="sr-only" aria-live="polite">
        {status === 'copied'
          ? 'Page copied as Markdown'
          : status === 'failed'
            ? "Couldn't copy. Use View .md instead."
            : ''}
      </span>
    </div>
  )
}
