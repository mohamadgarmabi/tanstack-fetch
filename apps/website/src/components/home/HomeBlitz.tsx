import { Link } from '@tanstack/react-router'
import { PACKAGE_VERSION, stackBlitzLinks } from './home.content'
import { HomeIcon } from './HomeIcon'

export function HomeBlitz() {
  return (
    <section className="home-blitz">
      <div className="home-section-head">
        <p className="home-eyebrow">Open in StackBlitz · v{PACKAGE_VERSION}</p>
        <h2>Run the examples in the browser.</h2>
        <p className="home-lead">
          Open the React demos in StackBlitz: Query, Next.js, SSE, tRPC and upload. The docs show
          the same <code>api.sse</code>, <code>api.ws</code>, <code>api.stream</code> and{' '}
          <code>createTRPCFetchClient</code> patterns for Vue, Nuxt, Solid, Angular, Svelte and
          SvelteKit.
        </p>
      </div>

      <ul>
        {stackBlitzLinks.map((item) => (
          <li key={item.label} className="fx-spotlight">
            {item.href ? (
              <a className="home-blitz-main" href={item.href} target="_blank" rel="noopener">
                {item.label}
                <span>
                  <HomeIcon name="bolt" /> StackBlitz <HomeIcon name="external" />
                </span>
              </a>
            ) : (
              <Link className="home-blitz-main" to={item.docs}>
                {item.label}
                <span>
                  <HomeIcon name="book" /> Docs
                </span>
              </Link>
            )}
            {item.href && (
              <Link className="home-blitz-docs" to={item.docs}>
                Docs
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
