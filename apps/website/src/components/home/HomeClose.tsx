import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import { AUTHOR_URL, footerColumns, GITHUB_URL, LINKEDIN_URL } from './home.content'
import { FlickeringGrid } from '@/components/backgrounds/FlickeringGrid'

const toHref = (href: string) => (href.startsWith('http') ? href : withBase(href))

export function HomeClose() {
  return (
    <>
      <section className="home-close">
        <FlickeringGrid
          className="home-close-grid"
          color="#ff7a18"
          squareSize={4}
          gridGap={6}
          flickerChance={0.2}
          maxOpacity={0.3}
        />
        <h2>Start with one request.</h2>
        <p>
          Add a token when you need auth, a plugin when you need retry, another entry when you need
          SSE, WebSocket, WebTransport, or NDJSON streams. The queryFn does not change. The first
          call is a few lines.
        </p>
        <div className="home-actions">
          <Link className="home-btn home-btn-primary" to={'/docs' as string}>
            Documentation
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </Link>
          <Link className="home-btn" to={'/examples/playground' as string}>
            Playground
          </Link>
          <a className="home-btn" href={GITHUB_URL} target="_blank" rel="noopener">
            GitHub
          </a>
        </div>
      </section>

      <footer className="home-footer">
        <div className="home-footer-brand">
          <strong>tanstack-fetch</strong>
          <p>Typed fetch for TanStack Query. Built in the open by Mohammad Garmabi.</p>
          <p className="home-footer-note">Not an official TanStack package.</p>
        </div>

        <div className="home-footer-grid">
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={toHref(link.href)}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="home-footer-bar">
          <p>© {new Date().getFullYear()} Mohammad Garmabi</p>
          <p>
            <a href={AUTHOR_URL} target="_blank" rel="noopener">
              GitHub
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener">
              LinkedIn
            </a>
            <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener">
              MIT License
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
