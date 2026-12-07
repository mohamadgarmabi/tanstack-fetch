import { Link } from '@tanstack/react-router'
import { highlightTypeScript } from './home-highlight'
import { quickstartCode } from './home.content'
import { HomeIcon } from './HomeIcon'

const highlighted = highlightTypeScript(quickstartCode)

export function HomeQuick() {
  return (
    <section className="home-quick">
      <div className="home-section-head">
        <p className="home-eyebrow">30-second start</p>
        <h2>Create a client. Pass the signal.</h2>
        <p className="home-lead">
          Install the package, create a client, pass signal. That is the whole setup.
        </p>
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
                <small>status, code, and body — Query's error state.</small>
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
