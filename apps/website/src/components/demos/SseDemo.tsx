import { isFetchError } from 'tanstack-fetch'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createTickApi, type Tick } from './mock-sse'

const snippet = `import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({
  plugins: ['sse-resume'],
  getToken: () => localStorage.getItem('access_token'),
})

const OrdersLive = () => {
  const { data, status, error, close } = useSse<Tick>('/orders/stream', {
    client: api,
  })

  if (status === 'error') return <p>{error?.message}</p>
  return (
    <>
      <p>{status} · tick #{data?.n}</p>
      <button onClick={close}>Close</button>
    </>
  )
}`

export function SseDemo() {
  const api = useMemo(() => createTickApi(8, 450), [])
  const [messages, setMessages] = useState<Tick[]>([])
  const [status, setStatus] = useState('Idle — start the stream')
  const [connected, setConnected] = useState(false)
  const sub = useRef<{ close: () => void } | null>(null)

  const stop = () => {
    sub.current?.close()
    sub.current = null
    setConnected(false)
    setStatus('Stream closed')
  }

  const start = () => {
    sub.current?.close()
    setMessages([])
    setConnected(true)
    setStatus('Connecting…')
    sub.current = api.sse<Tick>('/orders/stream', {
      onOpen: () => setStatus('Live · Authorization Bearer works (fetch SSE, not EventSource)'),
      onMessage: (data) => {
        setMessages((list) => [data, ...list].slice(0, 8))
        setStatus(`tick #${data.n}`)
      },
      onError: (error) => {
        setConnected(false)
        setStatus(isFetchError(error) ? `SSE FetchError ${error.status}` : `SSE error: ${error instanceof Error ? error.message : 'unknown'}`)
      },
      onClose: () => {
        setConnected(false)
        setStatus('Stream ended')
        sub.current = null
      },
    })
  }

  useEffect(() => () => sub.current?.close(), [])

  return (
    <section className="status-playground" aria-label="Live SSE demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · SSE</p>
          <h2>api.sse over fetch</h2>
          <p className="status-playground-lead">
            Real <code>tanstack-fetch/sse</code> against a mock event stream — cookies / <code>Authorization</code> work (unlike <code>EventSource</code>).
          </p>
        </div>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" disabled={connected} onClick={start}>Start stream</button>
        <button type="button" className="status-chip tone-rate" disabled={!connected} onClick={stop}>Close</button>
      </div>
      <p className="status-result" data-busy={connected ? '1' : '0'}>{status}</p>
      {messages.length > 0 && (
        <ul className="live-query-users sse-ticks">
          {messages.map((item) => (
            <li key={item.n}>#{item.n} · {item.at}</li>
          ))}
        </ul>
      )}
      <pre className="status-code"><code>{snippet}</code></pre>
    </section>
  )
}
