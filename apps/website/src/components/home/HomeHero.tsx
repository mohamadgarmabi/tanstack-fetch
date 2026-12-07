import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import { INSTALL_COMMANDS, PACKAGE_VERSION, RELEASE_POST_URL, releases } from './home.content'
import { HomeHeroConsole } from './HomeHeroConsole'

const npmInstall = INSTALL_COMMANDS.find((item) => item.id === 'npm') ?? INSTALL_COMMANDS[0]

export function HomeHero() {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(npmInstall.command)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <header className="home-hero">
      <a className="home-badge" href={withBase(RELEASE_POST_URL)}>
        <span>v{PACKAGE_VERSION}</span>
        {releases[0].title}
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </a>

      {/* Decorative outlined wordmark behind the headline. */}
      <svg className="hero-wordmark" viewBox="0 0 1000 200" aria-hidden="true">
        <defs>
          <linearGradient id="hero-wordmark-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hero-wordmark-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.6" stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Base outline draws in once; the trace layer runs a light around the letters. */}
        <text className="wordmark-base" x="500" y="178" textAnchor="middle">
          FETCH
        </text>
        <text className="wordmark-trace" x="500" y="178" textAnchor="middle">
          FETCH
        </text>
      </svg>

      <h1>
        Typed fetch for
        <br />
        TanStack Query
      </h1>

      <p className="home-hero-lead">
        One client that returns <strong>data</strong> on success, throws a typed{' '}
        <strong>FetchError</strong> on failure, and honors <strong>AbortSignal</strong>. Works with
        React, Vue, Solid, Svelte and Angular.
      </p>

      <div className="home-actions">
        <Link className="home-btn home-btn-primary" to={'/guide/getting-started' as string}>
          Get started
        </Link>
        <a className="home-btn" href={withBase('/docs')}>
          Read the docs
        </a>
      </div>

      <button type="button" className="hero-command" onClick={copy}>
        <span aria-hidden="true">$</span>
        <code>{npmInstall.command}</code>
        <span className="hero-command-copy">{copied ? 'Copied' : 'Copy'}</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? `Copied: ${npmInstall.command}` : ''}
      </span>

      <p className="home-hero-note">Independent project, not an official TanStack package.</p>

      <div className="hero-visual">
        <HomeHeroConsole />
      </div>
    </header>
  )
}
