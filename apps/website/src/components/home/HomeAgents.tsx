import { Link } from '@tanstack/react-router'
import { MCP_DOCS_URL, MCP_NPM_URL } from './home.content'
import { HomeIcon } from './HomeIcon'
import { formatCount } from '@/lib/queries/npm'
import { useNpmPackageStats } from '@/lib/queries/npm'

export function HomeAgents() {
  const { pkg } = useNpmPackageStats('tanstack-fetch-mcp')

  const version = pkg?.version ?? '0.1.3'
  const downloads = [
    { label: 'Downloads', value: pkg?.total ?? 0 },
    { label: '30 days', value: pkg?.monthly ?? 0 },
    { label: '7 days', value: pkg?.weekly ?? 0 },
  ]

  return (
    <section className="home-agents">
      <div className="home-section-head">
        <p className="home-eyebrow">For AI coding agents</p>
        <h2>Your agent writes the fetch calls.</h2>
        <p className="home-lead">
          <code>tanstack-fetch-mcp</code> is a Model Context Protocol server for coding agents. It
          exposes structured tools for docs search, entry points, examples, migration, changelog,
          and usage checks — so agents reach the right pattern the first time.
        </p>
      </div>

      <div className="home-agents-panel">
        <div className="home-agents-copy">
          <p className="home-agents-kicker">npm package · v{version}</p>
          <h3>
            <a href={MCP_NPM_URL} target="_blank" rel="noopener">
              tanstack-fetch-mcp
            </a>
          </h3>
          <p className="home-agents-text">
            Give Cursor, Claude Code, Codex, or any MCP client structured access to tanstack-fetch
            documentation and examples. The server runs over stdio and never executes user code.
          </p>

          <ul className="home-agents-stats">
            {downloads.map((stat) => (
              <li key={stat.label}>
                <a href={MCP_NPM_URL} target="_blank" rel="noopener">
                  <strong>{formatCount(stat.value)}</strong>
                  <span>{stat.label}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="home-actions home-actions-start">
            <Link className="home-btn home-btn-primary" to={MCP_DOCS_URL as string}>
              Setup guide
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
            <a className="home-btn" href={MCP_NPM_URL} target="_blank" rel="noopener">
              npm
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
          </div>
        </div>

        <div className="home-agents-install">
          <p className="home-agents-kicker">Install &amp; run</p>
          <div className="home-agents-commands">
            <div className="home-agents-command">
              <span className="home-agents-prompt">$</span>
              <code>npm install tanstack-fetch-mcp</code>
            </div>
            <div className="home-agents-command">
              <span className="home-agents-prompt">$</span>
              <code>npx -y tanstack-fetch-mcp</code>
            </div>
          </div>
          <p className="home-agents-note">
            stdio transport · Node.js 18+ ·<Link to={MCP_DOCS_URL as string}>client config</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
