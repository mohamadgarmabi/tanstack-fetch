import { Link } from '@tanstack/react-router'
import { PACKAGE_VERSION, packages } from './home.content'

export function HomePackages() {
  return (
    <section className="home-packages">
      <div className="home-section-head">
        <p className="home-eyebrow">Entry points · v{PACKAGE_VERSION}</p>
        <h2>Import only the piece you call.</h2>
        <p className="home-lead">
          None of these are required on day one. Add an entry when the feature shows up — Solid,
          Angular, and Svelte stay on the HTTP core; React / Vue adapters and CLIs are optional.
        </p>
      </div>

      <ul>
        {packages.map((item) => (
          <li key={item.spec}>
            <Link className="fx-spotlight" to={item.href}>
              <div>
                <h3>{item.title}</h3>
                <code>{item.spec}</code>
              </div>
              <p>{item.text}</p>
              <div className="home-package-tags">
                {item.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
