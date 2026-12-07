import { Link } from '@tanstack/react-router'
import { whyAxios } from './home.content'
import { HomeIcon } from './HomeIcon'

const WHY_ICONS: ('query' | 'server' | 'stream')[] = ['query', 'server', 'stream']

export function HomeWhy() {
  return (
    <section className="home-why">
      <div className="home-section-head">
        <p className="home-eyebrow">Why not axios?</p>
        <h2>Same job. Query-shaped answer.</h2>
        <p className="home-lead">
          axios, ky, and ofetch are solid HTTP clients. tanstack-fetch is shaped for the call site
          TanStack Query already expects.
        </p>
      </div>

      <ul>
        {whyAxios.map((item, index) => (
          <li key={item.title} className="fx-spotlight">
            <span className="home-card-icon">
              <HomeIcon name={WHY_ICONS[index] ?? 'bolt'} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>

      <p className="home-why-link">
        <Link to={'/guide/comparison' as string}>
          Read the full comparison <HomeIcon name="arrow" />
        </Link>
      </p>
    </section>
  )
}
