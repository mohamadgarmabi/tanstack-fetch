'use client'

import { withBase } from '@/lib/content'
import { PACKAGE_VERSION } from '@/components/home/home.content'
import { NpmDownloadBadges } from './NpmDownloadBadges'

export function PackagesFeatured() {
  return (
    <section className="packages-hero-panel" aria-label="Featured package tanstack-fetch">
      <p className="status-playground-eyebrow">Featured · v{PACKAGE_VERSION}</p>
      <h2 className="packages-featured-title">tanstack-fetch</h2>
      <p>
        Typed Fetch for TanStack Query — <strong>4xx handlers (incl. 429)</strong>, SSR, SSE, upload, tRPC.
      </p>
      <NpmDownloadBadges packageName="tanstack-fetch" />
      <div className="npm-card-actions">
        <a className="npm-chip brand" href={withBase('/guide/getting-started')}>Get started</a>
        <a className="npm-chip" href={withBase('/examples/playground')}>Live demos</a>
        <a className="npm-chip" href={withBase('/guide/configuration')}>Configuration</a>
        <a className="npm-chip" href={withBase('/recipes/rate-limit')}>429 rate limit</a>
        <a className="npm-chip" href="https://www.npmjs.com/package/tanstack-fetch" target="_blank" rel="noopener">npm</a>
      </div>
    </section>
  )
}
