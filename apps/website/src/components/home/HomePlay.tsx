import { useState } from 'react'
import { StatusPlayground } from '@/components/demos/StatusPlayground'
import { RealtimeDemo } from '@/components/demos/RealtimeDemo'

const TABS = [
  { id: 'status', label: 'HTTP status' },
  { id: 'ws', label: 'WebSocket' },
  { id: 'transport', label: 'WebTransport' },
  { id: 'stream', label: 'NDJSON' },
] as const

export function HomePlay() {
  const [active, setActive] = useState<(typeof TABS)[number]['id']>('status')

  return (
    <section className="home-play">
      <div className="home-section-head">
        <p className="home-eyebrow">Playground</p>
        <h2>Click a status. Open a socket. It runs in the browser.</h2>
        <p className="home-lead">
          createFetch against mock servers: HTTP status handlers, WebSocket, WebTransport, and
          NDJSON streams. It is the same client, not a screenshot.
        </p>
      </div>
      <div
        className="home-install-managers home-play-tabs"
        role="tablist"
        aria-label="Playground demo"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            className={`home-install-manager${tab.id === active ? ' is-active' : ''}`}
            aria-selected={tab.id === active}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {active === 'status' && <StatusPlayground />}
      {active !== 'status' && <RealtimeDemo key={active} kind={active} />}
    </section>
  )
}
