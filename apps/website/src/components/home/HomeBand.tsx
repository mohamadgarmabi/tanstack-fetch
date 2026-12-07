import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import { CHANGELOG_URL, NPM_URL, PACKAGE_VERSION, integrations, runtimes } from './home.content'
import { LiquidGlass } from './LiquidGlass'
import { HomeIcon } from './HomeIcon'

const toHref = (href: string) => (href.startsWith('http') ? href : withBase(href))

// Downloads live in the hero; the band covers footprint and reach.
const stats = [
  {
    value: '3.97KB',
    label: 'gzip HTTP core',
    href: 'https://bundlephobia.com/package/tanstack-fetch',
    icon: 'feather' as const,
  },
  { value: '0', label: 'runtime dependencies', href: NPM_URL, icon: 'layers' as const },
  { value: '8', label: 'frameworks supported', href: '/docs', icon: 'atom' as const },
  {
    value: `v${PACKAGE_VERSION}`,
    label: 'current release',
    href: CHANGELOG_URL,
    icon: 'bolt' as const,
  },
]

export function HomeBand() {
  return (
    <section className="home-band">
      <ul className="home-stats">
        {stats.map((stat) => (
          <LiquidGlass key={stat.label} as="li" radius={16} scale={-60} gOffset={4} bOffset={8}>
            <a
              href={toHref(stat.href)}
              target={stat.href.startsWith('http') ? '_blank' : undefined}
              rel="noopener"
            >
              <span className="home-stat-icon">
                <HomeIcon name={stat.icon} />
              </span>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </a>
          </LiquidGlass>
        ))}
      </ul>

      <div className="home-pills">
        <p>Runs on</p>
        <ul>
          {runtimes.map((item) => (
            <li key={item.label}>
              <a href={toHref(item.href)}>{item.label}</a>
            </li>
          ))}
        </ul>
      </div>

      <div className="home-pills">
        <p>Works with</p>
        <ul>
          {integrations.map((item) => (
            <li key={item.label}>
              <a href={toHref(item.href)}>{item.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
