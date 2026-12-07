'use client'

import { withBase } from '@/lib/content'
import { useEffect, useState } from 'react'
import { countBadgeUrl, formatUpdatedAt, useNpmPackages } from '@/lib/queries/npm'

const format = (n: number) => n.toLocaleString('en-US')

export function NpmPackages({
  highlight = 'tanstack-fetch',
  limit = 0,
  showTotals = true,
}: {
  highlight?: string
  limit?: number | string
  showTotals?: boolean
}) {
  const { data, loading: isLoading, live, error, refresh: refetch } = useNpmPackages()
  const [nonce, setNonce] = useState('')
  useEffect(() => setNonce(String(Date.now())), [])
  const max = Number(limit)
  const list = [...(data?.packages ?? [])].sort((a, b) => b.monthly - a.monthly)
  const packages = max > 0 ? list.slice(0, max) : list
  const isLive = !isLoading && live
  const status = isLoading ? 'fetching from npm…' : isLive ? 'live from npm' : 'snapshot'
  const refresh = () => void refetch()
  return (
    <div className="npm-packages" data-live={isLive ? 'true' : 'false'}>
      {showTotals && (
        <div className="npm-totals">
          <div className="npm-total-card">
            <span className="npm-total-label">Weekly downloads</span>
            <strong className="npm-total-value">{format(data.totals.weekly)}</strong>
          </div>
          <div className="npm-total-card">
            <span className="npm-total-label">Monthly downloads</span>
            <strong className="npm-total-value">{format(data.totals.monthly)}</strong>
          </div>
          <div className="npm-total-card">
            <span className="npm-total-label">Packages</span>
            <strong className="npm-total-value">{data.packages.length}</strong>
          </div>
        </div>
      )}
      <p className="npm-author">
        Published as{' '}
        <a href="https://www.npmjs.com/~mohammad.garmabi" target="_blank" rel="noopener">
          mohammad.garmabi
        </a>{' '}
        ·{' '}
        <a href="https://www.linkedin.com/in/mohammad-garmabi/" target="_blank" rel="noopener">
          LinkedIn
        </a>{' '}
        ·{' '}
        <span>
          {status} · {formatUpdatedAt(data?.updatedAt ?? '')}
        </span>{' '}
        ·{' '}
        <button
          type="button"
          className="npm-refresh"
          disabled={isLoading}
          onClick={() => void refresh()}
        >
          {isLoading ? 'Refreshing…' : 'Refresh'}
        </button>
      </p>
      {error && <p className="npm-stats-error">{error}</p>}
      <div className="npm-grid">
        {packages.map((pkg) => (
          <article
            key={pkg.name}
            className={`npm-card${pkg.name === highlight ? ' highlight' : ''}`}
          >
            <div className="npm-card-top">
              <h3>
                <a
                  href={`https://www.npmjs.com/package/${pkg.name}`}
                  target="_blank"
                  rel="noopener"
                >
                  {pkg.name}
                </a>
              </h3>
              <span className="npm-version">v{pkg.version}</span>
            </div>
            <p className="npm-desc">{pkg.description}</p>
            <div className="npm-badges">
              <img
                src={countBadgeUrl('week', pkg.weekly, 'ff7a18')}
                alt={`${pkg.name} weekly downloads`}
                loading="lazy"
              />
              <img
                src={countBadgeUrl('month', pkg.monthly, 'c62818')}
                alt={`${pkg.name} monthly downloads`}
                loading="lazy"
              />
              <img
                src={`https://img.shields.io/npm/v/${pkg.name}?color=6b7c3a${nonce ? `&cacheSeconds=60&t=${nonce}` : ''}`}
                alt={`${pkg.name} version`}
                loading="lazy"
              />
            </div>
            <div className="npm-stats">
              <span>{format(pkg.weekly)} / week</span>
              <span>{format(pkg.monthly)} / month</span>
            </div>
            <div className="npm-card-actions">
              <a
                className="npm-chip"
                href={`https://www.npmjs.com/package/${pkg.name}`}
                target="_blank"
                rel="noopener"
              >
                npm
              </a>
              {pkg.name === highlight && (
                <a className="npm-chip brand" href={withBase('/guide/getting-started')}>
                  Docs
                </a>
              )}
              {pkg.name === highlight && (
                <a className="npm-chip" href={withBase('/examples/playground')}>
                  Live demos
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
