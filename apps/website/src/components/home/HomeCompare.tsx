import { Link } from '@tanstack/react-router'
import { withBase } from '@/lib/content'
import type { CompareMark, CompareRow } from './home.type'
import { compareRows } from './home.content'
import { HomeIcon } from './HomeIcon'

type Library = keyof Omit<CompareRow, 'feature' | 'href'>

const libraries: { key: Library; label: string }[] = [
  { key: 'fetch', label: 'tanstack-fetch' },
  { key: 'axios', label: 'axios' },
  { key: 'ky', label: 'ky' },
  { key: 'ofetch', label: 'ofetch' },
]

const labelFor = (mark: CompareMark) => {
  if (mark === 'yes') return 'Built in'
  if (mark === 'partial') return 'With your own code'
  return 'Not built in'
}

const iconFor = (mark: CompareMark) => {
  if (mark === 'yes') return 'check'
  if (mark === 'partial') return 'partial'
  return 'cross'
}

const scoreFor = (key: Library) => compareRows.filter((row) => row[key] === 'yes').length

export function HomeCompare() {
  return (
    <section className="home-compare">
      <div className="home-section-head">
        <p className="home-eyebrow">Comparison</p>
        <h2>Compared with the usual clients.</h2>
        <p className="home-lead">
          axios, ky, and ofetch are all capable HTTP clients. tanstack-fetch is shaped for the
          TanStack Query call site, and for the SSR, SSE, and tRPC cases that sit next to it.
        </p>
      </div>

      <div className="cmp-card">
        <div className="cmp-scroll">
          <table className="cmp-table">
            <thead>
              <tr>
                <th scope="col" className="cmp-feature-col">
                  Feature
                </th>
                {libraries.map((lib) => (
                  <th key={lib.key} scope="col" className={lib.key === 'fetch' ? 'is-us' : ''}>
                    {lib.key === 'fetch' ? (
                      <span className="cmp-us">
                        <img src={withBase('/images/logo.jpg')} alt="" width={22} height={22} />
                        <span className="cmp-us-name">{lib.label}</span>
                      </span>
                    ) : (
                      lib.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row) => (
                <tr key={row.feature}>
                  <th scope="row">
                    <Link to={row.href}>
                      {row.feature} <HomeIcon name="arrow" />
                    </Link>
                  </th>
                  {libraries.map((lib) => (
                    <td key={lib.key} className={lib.key === 'fetch' ? 'is-us' : ''}>
                      <span
                        className="cmp-mark"
                        data-mark={row[lib.key]}
                        title={labelFor(row[lib.key])}
                      >
                        <HomeIcon name={iconFor(row[lib.key])} />
                        <span className="cmp-sr">{labelFor(row[lib.key])}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Built in</th>
                {libraries.map((lib) => (
                  <td key={lib.key} className={lib.key === 'fetch' ? 'is-us' : ''}>
                    <span className="cmp-score">
                      <strong>{scoreFor(lib.key)}</strong>/{compareRows.length}
                    </span>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="cmp-foot">
        <ul className="cmp-legend">
          <li>
            <span className="cmp-mark" data-mark="yes">
              <HomeIcon name="check" />
            </span>
            First-class
          </li>
          <li>
            <span className="cmp-mark" data-mark="partial">
              <HomeIcon name="partial" />
            </span>
            Possible, with extra adaptation
          </li>
          <li>
            <span className="cmp-mark" data-mark="no">
              <HomeIcon name="cross" />
            </span>
            Not built in
          </li>
        </ul>
        <Link className="cmp-link" to={'/guide/comparison' as string}>
          Full comparison <HomeIcon name="arrow" />
        </Link>
      </div>
    </section>
  )
}
