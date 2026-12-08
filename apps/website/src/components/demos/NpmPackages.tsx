'use client'

import { withBase } from '@/lib/content'
import { useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { formatCount, formatUpdatedAt, useNpmPackages, type NpmPackageRow } from '@/lib/queries/npm'

const format = (n: number) => n.toLocaleString('en-US')

// npm descriptions are cut at 120 chars and some are raw README markdown.
const cleanDescription = (text: string) => {
  const plain = text.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim()
  return text.length >= 120 ? `${plain.replace(/\s+\S*$/, '')}…` : plain
}

function InstallCommand({ name }: { name: string }) {
  const [copied, setCopied] = useState(false)
  const command = `npm i ${name}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard can be blocked (insecure context, permissions): the command stays visible to select by hand.
    }
  }
  return (
    <div className="npm-install">
      <code>
        <span aria-hidden="true">$ </span>
        {command}
      </code>
      <button
        type="button"
        className="npm-install-copy"
        onClick={() => void copy()}
        aria-label={copied ? `Copied ${command}` : `Copy ${command}`}
      >
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      </button>
    </div>
  )
}

function PackageCard({
  pkg,
  highlight,
  maxMonthly,
}: {
  pkg: NpmPackageRow
  highlight: boolean
  maxMonthly: number
}) {
  const share = maxMonthly > 0 ? Math.max(2, Math.round((pkg.monthly / maxMonthly) * 100)) : 0
  const npmUrl = `https://www.npmjs.com/package/${pkg.name}`
  return (
    <article className={`npm-card${highlight ? ' highlight' : ''}`}>
      <header className="npm-card-top">
        <h3>
          <a href={npmUrl} target="_blank" rel="noopener">
            {pkg.name}
          </a>
        </h3>
        <span className="npm-version">v{pkg.version}</span>
      </header>
      <p className="npm-desc">{cleanDescription(pkg.description) || 'No description on npm.'}</p>
      <dl className="npm-stats">
        <div>
          <dt>Week</dt>
          <dd>{formatCount(pkg.weekly)}</dd>
        </div>
        <div>
          <dt>Month</dt>
          <dd>{formatCount(pkg.monthly)}</dd>
        </div>
        <div>
          <dt>All time</dt>
          <dd>{formatCount(pkg.total ?? 0)}</dd>
        </div>
      </dl>
      <div
        className="npm-share"
        role="img"
        aria-label={`${format(pkg.monthly)} downloads in the last month`}
      >
        <span style={{ width: `${share}%` }} />
      </div>
      <InstallCommand name={pkg.name} />
      <div className="npm-card-actions">
        <a className="npm-chip" href={npmUrl} target="_blank" rel="noopener">
          npm
        </a>
        {highlight && (
          <a className="npm-chip brand" href={withBase('/guide/getting-started')}>
            Docs
          </a>
        )}
        {highlight && (
          <a className="npm-chip" href={withBase('/examples/playground')}>
            Live demos
          </a>
        )}
      </div>
    </article>
  )
}

export function NpmPackages({
  highlight = 'tanstack-fetch',
  limit = 0,
  showTotals = true,
}: {
  highlight?: string
  limit?: number | string
  showTotals?: boolean
}) {
  const { data, loading: isLoading, live, error, refresh } = useNpmPackages()
  const max = Number(limit)
  const list = [...(data?.packages ?? [])].sort((a, b) => b.monthly - a.monthly)
  const packages = max > 0 ? list.slice(0, max) : list
  const maxMonthly = list[0]?.monthly ?? 0
  const allTime = list.reduce((sum, pkg) => sum + (pkg.total ?? 0), 0)
  const isLive = !isLoading && live
  const status = isLoading ? 'Fetching from npm…' : isLive ? 'Live from npm' : 'Snapshot'
  const totals = [
    ['Weekly downloads', data.totals.weekly],
    ['Monthly downloads', data.totals.monthly],
    ['All-time downloads', allTime],
    ['Packages', list.length],
  ] as const
  return (
    <div className="npm-packages" data-live={isLive ? 'true' : 'false'}>
      {showTotals && (
        <div className="npm-totals">
          {totals.map(([label, value]) => (
            <div key={label} className="npm-total-card">
              <span className="npm-total-label">{label}</span>
              <strong className="npm-total-value">{format(value)}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="npm-toolbar">
        <span className="npm-status" aria-live="polite">
          <span className="npm-status-dot" aria-hidden="true" />
          {status} · {formatUpdatedAt(data?.updatedAt ?? '')}
        </span>
        <span className="npm-toolbar-links">
          <a href="https://www.npmjs.com/~mohammad.garmabi" target="_blank" rel="noopener">
            ~mohammad.garmabi
          </a>
          <button
            type="button"
            className="npm-refresh"
            disabled={isLoading}
            onClick={() => void refresh()}
          >
            <RefreshCw size={13} aria-hidden="true" className={isLoading ? 'spinning' : ''} />
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </button>
        </span>
      </div>
      {error && <p className="npm-stats-error">{error}</p>}
      <div className="npm-grid">
        {packages.map((pkg) => (
          <PackageCard
            key={pkg.name}
            pkg={pkg}
            highlight={pkg.name === highlight}
            maxMonthly={maxMonthly}
          />
        ))}
      </div>
    </div>
  )
}
