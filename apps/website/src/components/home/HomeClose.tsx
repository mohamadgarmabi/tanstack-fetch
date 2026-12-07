import { Link } from '@tanstack/react-router'
import { GITHUB_URL } from './home.content'

export function HomeClose() {
  return (
    <section className="home-close">
      <h2>Start with one request.</h2>
      <p>
        Add a token when you need auth, a plugin when you need retries, and an entry point when you
        need SSE, WebSocket, WebTransport or NDJSON. Your queryFn stays the same, and the first call
        takes a few lines.
      </p>
      <div className="home-actions">
        <Link className="home-btn home-btn-primary" to={'/docs' as string}>
          Read the docs
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </Link>
        <Link className="home-btn" to={'/examples/playground' as string}>
          Try the playground
        </Link>
        <a className="home-btn" href={GITHUB_URL} target="_blank" rel="noopener">
          GitHub
        </a>
      </div>
    </section>
  )
}
