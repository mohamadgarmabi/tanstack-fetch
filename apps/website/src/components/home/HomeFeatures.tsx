import { features } from './home.content'
import { HomeIcon } from './HomeIcon'

const ICON_BY_FEATURE: Record<
  string,
  | 'query'
  | 'error'
  | 'shield'
  | 'refresh'
  | 'devtools'
  | 'feather'
  | 'plug'
  | 'server'
  | 'stream'
  | 'layers'
  | 'upload'
  | 'link'
  | 'code'
  | 'atom'
  | 'triangle'
> = {
  'Query-shaped client': 'query',
  'Typed FetchError': 'error',
  'Status handlers': 'shield',
  'Refresh on 401': 'refresh',
  'Request DevTools': 'devtools',
  '3.97KB HTTP core': 'feather',
  Plugins: 'plug',
  'SSR forwarding': 'server',
  'SSE with auth': 'stream',
  'API mocks': 'layers',
  'Upload progress': 'upload',
  'tRPC link': 'link',
  'OpenAPI codegen': 'code',
  'React helpers': 'atom',
  'Vue & Nuxt helpers': 'triangle',
}

export function HomeFeatures() {
  return (
    <section className="home-features">
      <div className="home-section-head">
        <p className="home-eyebrow">Features</p>
        <h2>Everything a queryFn client needs.</h2>
      </div>

      <ul>
        {features.map((feature) => (
          <li key={feature.title} className="fx-spotlight">
            <span className="home-card-icon">
              <HomeIcon name={ICON_BY_FEATURE[feature.title] ?? 'bolt'} />
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
