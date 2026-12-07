import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { highlightTypeScript } from './home-highlight'
import { INSTALL_COMMANDS, quickstartCode } from './home.content'
import { HomeIcon } from './HomeIcon'

const highlighted = highlightTypeScript(quickstartCode)

type ManagerId = (typeof INSTALL_COMMANDS)[number]['id']

export function HomeQuick() {
  const [activeId, setActiveId] = useState<ManagerId>(INSTALL_COMMANDS[0].id)
  const [copied, setCopied] = useState(false)
  const active = INSTALL_COMMANDS.find((item) => item.id === activeId) ?? INSTALL_COMMANDS[0]

  const select = (id: ManagerId) => {
    setActiveId(id)
    setCopied(false)
  }

  const copyInstall = async () => {
    await navigator.clipboard.writeText(active.command)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <section className="home-quick">
      <div className="home-section-head">
        <h2>Install in one command.</h2>
        <p className="home-lead">
          Install the package, create one client, and pass Query's signal. That's the whole setup.
        </p>
      </div>

      <div className="home-install-wrap">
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
        <button className="home-install" type="button" onClick={copyInstall}>
          <span className="home-install-prompt">$</span>
          <code>{active.command}</code>
          <span className={`home-install-copy${copied ? ' is-copied' : ''}`}>
            {copied ? 'Copied' : 'Copy'}
          </span>
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? `Copied: ${active.command}` : ''}
        </span>
      </div>

      <div className="home-quick-grid">
        <div className="home-code">
          <div className="home-code-bar">
            <span className="home-code-dots" aria-hidden="true" />
            <span>app.ts</span>
          </div>
          <pre>
            <code dangerouslySetInnerHTML={{ __html: highlighted }} />
          </pre>
        </div>

        <div className="home-quick-side">
          <p className="home-quick-kicker">What the queryFn gets</p>
          <ol>
            <li>
              <span className="home-quick-step">1</span>
              <div>
                <strong>Data on success</strong>
                <small>Parsed JSON, typed by your generic.</small>
              </div>
              <HomeIcon name="check" />
            </li>
            <li>
              <span className="home-quick-step">2</span>
              <div>
                <strong>
                  <code>FetchError</code> on failure
                </strong>
                <small>Status, code and body, ready for Query's error state.</small>
              </div>
              <HomeIcon name="check" />
            </li>
            <li>
              <span className="home-quick-step">3</span>
              <div>
                <strong>
                  <code>AbortSignal</code> honored
                </strong>
                <small>Unmounts and refetches cancel in flight.</small>
              </div>
              <HomeIcon name="check" />
            </li>
          </ol>
          <Link className="home-btn home-btn-primary" to={'/guide/getting-started' as string}>
            Get started
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  )
}
