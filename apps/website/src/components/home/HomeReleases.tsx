import { useRef, useState, useEffect } from 'react'
import { Link } from '@tanstack/react-router'
import { releases, PACKAGE_VERSION } from './home.content'

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

export function HomeReleases() {
  const trackRef = useRef<HTMLOListElement>(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  const sync = () => {
    const el = trackRef.current
    if (!el) return
    setAtStart(el.scrollLeft <= 2)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2)
  }

  const step = (direction: 1 | -1) => {
    const el = trackRef.current
    const card = el?.querySelector<HTMLElement>('.hero-release')
    if (!el || !card) return
    el.scrollBy({ left: direction * (card.offsetWidth + 12), behavior: 'smooth' })
  }

  useEffect(() => {
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])

  return (
    <section className="hero-releases" aria-label="Release history">
      <div className="hero-releases-head">
        <p className="hero-releases-title">What's new</p>
        <div className="hero-releases-nav">
          <button
            type="button"
            aria-label="Previous releases"
            disabled={atStart}
            onClick={() => step(-1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8H3M7 4 3 8l4 4" />
            </svg>
          </button>
          <button type="button" aria-label="Next releases" disabled={atEnd} onClick={() => step(1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <ol ref={trackRef} className="hero-releases-track" onScroll={sync}>
        {releases.map((item, index) => (
          <li key={item.version}>
            <Link className={`hero-release${index === 0 ? ' is-latest' : ''}`} to={item.href}>
              <span className="hero-release-top">
                <span className="hero-release-version">v{item.version}</span>
                {index === 0 && <span className="hero-release-new">Latest</span>}
                <time dateTime={item.date}>{formatDate(item.date)}</time>
              </span>
              <strong>{item.title}</strong>
              <span className="hero-release-text">{item.text}</span>
              <span className="hero-release-more">
                Read the post
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
