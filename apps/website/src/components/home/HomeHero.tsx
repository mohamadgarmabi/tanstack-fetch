import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import {
  GITHUB_URL,
  INSTALL_COMMANDS,
  NPM_URL,
  PACKAGE_VERSION,
  RELEASE_POST_URL,
  releases,
} from './home.content'
import { LiquidGlass } from './LiquidGlass'
import { FlickeringGrid } from '@/components/backgrounds/FlickeringGrid'
import { HomeHeroConsole } from './HomeHeroConsole'
import { HomeReleases } from './HomeReleases'
import { HomeIcon } from './HomeIcon'
import { formatCount } from '@/lib/queries/npm'
import { useGithubStars } from '@/lib/queries/github'
import { useNpmPackageStats } from '@/lib/queries/npm'

const releaseVersion = `v${PACKAGE_VERSION}`

export function HomeHero() {
  const { pkg: npmPkg } = useNpmPackageStats('tanstack-fetch')
  const { stars } = useGithubStars()
  const downloadStats = [
    { label: 'Downloads', value: npmPkg?.total ?? 0 },
    { label: '30 days', value: npmPkg?.monthly ?? 0 },
    { label: '7 days', value: npmPkg?.weekly ?? 0 },
    { label: 'Yesterday', value: npmPkg?.daily ?? 0 },
  ]
  const [activeId, setActiveId] = useState<(typeof INSTALL_COMMANDS)[number]['id']>(
    INSTALL_COMMANDS[0].id,
  )
  const [copied, setCopied] = useState(false)

  const active = INSTALL_COMMANDS.find((item) => item.id === activeId) ?? INSTALL_COMMANDS[0]

  const select = (id: (typeof INSTALL_COMMANDS)[number]['id']) => {
    setActiveId(id)
    setCopied(false)
  }

  const copyInstall = async () => {
    await navigator.clipboard.writeText(active.command)
    setCopied(true)
    window.setTimeout(() => {
      setCopied(false)
    }, 1600)
  }

  return (
    <header className="home-hero">
      <div className="hero-bg" aria-hidden="true">
        <FlickeringGrid
          className="hero-bg-flicker"
          color="#ff7a18"
          squareSize={4}
          gridGap={6}
          flickerChance={0.22}
          maxOpacity={0.32}
        />
        <div className="hero-bg-glow" />
      </div>

      <div className="hero-grid">
        <div className="hero-copy">
          <LiquidGlass
            as="a"
            className="home-badge"
            href={withBase(RELEASE_POST_URL)}
            radius={999}
            scale={-90}
          >
            <span>{releaseVersion}</span>
            {releases[0].title}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </LiquidGlass>

          <p className="home-hero-brand">tanstack-fetch</p>
          <h1>
            Typed fetch,
            <br />
            <em>made simple.</em>
          </h1>

          <p className="home-hero-lead">
            One request. Data back on success, typed <code>FetchError</code> on failure, AbortSignal
            honored — shaped for TanStack Query. SSR, SSE, WebSocket, upload, refresh-token, and
            tRPC stay optional.
          </p>
          <p className="home-hero-note">Independent project — not an official TanStack package.</p>

          <div className="home-actions">
            <Link className="home-btn home-btn-primary" to={'/docs' as string}>
              <span className="home-btn-shine" aria-hidden="true" />
              Documentation
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
            <LiquidGlass
              as="a"
              className="home-btn"
              href={withBase('/examples/playground')}
              radius={999}
              scale={-110}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 4.5v7l6-3.5-6-3.5z" />
              </svg>
              Playground
            </LiquidGlass>
            <LiquidGlass
              as="a"
              className="home-btn"
              href={GITHUB_URL}
              target="_blank"
              rel="noopener"
              radius={999}
              scale={-110}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.5a6.5 6.5 0 0 0-2.05 12.66c.32.06.44-.14.44-.31v-1.08c-1.78.39-2.16-.86-2.16-.86-.29-.73-.7-.93-.7-.93-.57-.39.05-.38.05-.38.63.04.96.65.96.65.56.96 1.47.68 1.83.52.06-.41.22-.68.4-.84-1.42-.16-2.91-.71-2.91-3.16 0-.7.25-1.27.66-1.72-.07-.16-.29-.81.06-1.69 0 0 .54-.17 1.77.66a6.1 6.1 0 0 1 3.22 0c1.23-.83 1.77-.66 1.77-.66.35.88.13 1.53.06 1.69.41.45.66 1.02.66 1.72 0 2.46-1.5 3-2.93 3.15.23.2.44.59.44 1.19v1.77c0 .17.12.37.44.31A6.5 6.5 0 0 0 8 1.5z" />
              </svg>
              GitHub
            </LiquidGlass>
          </div>

          <LiquidGlass className="home-install-wrap" radius={18} scale={-110}>
            <div className="home-install-head">
              <span className="home-install-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <div className="home-install-managers" role="tablist" aria-label="Package manager">
                {INSTALL_COMMANDS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    className={`home-install-manager${item.id === activeId ? ' is-active' : ''}`}
                    aria-selected={item.id === activeId}
                    onClick={() => select(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <button className="home-install" type="button" onClick={copyInstall}>
              <span className="home-install-prompt">$</span>
              <code>{active.command}</code>
              <span className={`home-install-copy${copied ? ' is-copied' : ''}`}>
                {copied ? (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
                    <path d="M10.5 3.5v-.2A1.3 1.3 0 0 0 9.2 2H3.8A1.3 1.3 0 0 0 2.5 3.3v5.4A1.3 1.3 0 0 0 3.8 10h.2" />
                  </svg>
                )}
                {copied ? 'Copied' : 'Copy'}
              </span>
            </button>
          </LiquidGlass>

          <div className="hero-stats">
            {downloadStats.map((stat) => (
              <a
                key={stat.label}
                className="hero-stat"
                href={NPM_URL}
                target="_blank"
                rel="noopener"
                title="Last build snapshot"
              >
                <strong>{formatCount(stat.value)}</strong>
                <span>{stat.label}</span>
              </a>
            ))}
            <a
              className="hero-stat hero-stat-star"
              href={GITHUB_URL}
              target="_blank"
              rel="noopener"
            >
              <strong>
                <HomeIcon name="star" />
                {stars ?? '—'}
              </strong>
              <span>Stars</span>
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <HomeHeroConsole />
        </div>
      </div>

      <HomeReleases />
    </header>
  )
}
