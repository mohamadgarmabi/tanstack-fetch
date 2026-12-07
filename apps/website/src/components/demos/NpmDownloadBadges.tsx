'use client'

import { useEffect, useState } from 'react'
import { countBadgeUrl, useNpmPackageStats } from '@/lib/queries/npm'

export function NpmDownloadBadges({ packageName = 'tanstack-fetch', 'package-name': kebab }: { packageName?: string; 'package-name'?: string }) {
  const name = kebab ?? packageName
  const { pkg } = useNpmPackageStats(name)
  const [nonce, setNonce] = useState('')
  useEffect(() => setNonce(String(Date.now())), [])
  const href = `https://www.npmjs.com/package/${name}`
  const bust = nonce ? `&cacheSeconds=60&t=${nonce}` : ''
  const badge = (label: string, value: number | undefined, color: string, alt: string) => (
    <a href={href} target="_blank" rel="noopener">
      <img src={countBadgeUrl(label, value ?? 0, color, 'for-the-badge')} alt={`${name} ${alt}`} />
    </a>
  )
  return (
    <p className="npm-download-badges">
      <a href={href} target="_blank" rel="noopener">
        <img src={`https://img.shields.io/npm/v/${name}?style=for-the-badge&color=ff7a18&label=npm${bust}`} alt={`${name} on npm`} />
      </a>
      {badge('downloads/week', pkg?.weekly, 'f05a12', 'weekly downloads')}
      {badge('downloads/month', pkg?.monthly, 'c62818', 'monthly downloads')}
      {badge('total downloads', pkg?.total, '6b7c3a', 'total downloads')}
    </p>
  )
}
