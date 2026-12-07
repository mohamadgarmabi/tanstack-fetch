import { isFetchError } from 'tanstack-fetch'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createTickApi, type Tick } from './mock-sse'

type Status = 'connecting' | 'connected' | 'disconnected' | 'error'

const snippet = `import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  plugins: ['sse-resume'],
  getToken: () => localStorage.getItem('access_token'),
})

const OrdersLive = () => {
  // Pass client — FetchProvider is optional
  const { data, status, error, close } = useSse<Tick>('/orders/stream', {
    client: api,
  })

  if (status === 'error') return <p>{error?.message}</p>

  return (
    <div>
      <p>{status}</p>
      <p>{data ? \`#\${data.n}\` : '—'}</p>
      <button type="button" onClick={close}>Disconnect</button>
    </div>
  )
}`

export function UseSseDemo() {
  const api = useMemo(() => createTickApi(6, 400), [])
  const [messages, setMessages] = useState<Tick[]>([])
  const [status, setStatus] = useState<Status>('disconnected')
  const [errorText, setErrorText] = useState('')
  const sub = useRef<{ close: () => void } | null>(null)
  const statusRef = useRef<Status>(status)
  statusRef.current = status

  const stop = () => {
    sub.current?.close()
    sub.current = null
    if (statusRef.current !== 'error') setStatus('disconnected')
  }

  const start = () => {
    sub.current?.close()
    setMessages([])
    setErrorText('')
    setStatus('connecting')
    sub.current = api.sse<Tick>('/orders/stream', {
      onOpen: () => setStatus('connected'),
      onMessage: (data) => setMessages((list) => [data, ...list].slice(0, 8)),
      onError: (error) => {
        setStatus('error')
        setErrorText(isFetchError(error) ? `FetchError ${error.status}` : error instanceof Error ? error.message : 'unknown')
      },
      onClose: () => {
        if (statusRef.current !== 'error') setStatus('disconnected')
        sub.current = null
      },
    })
  }

  useEffect(() => () => sub.current?.close(), [])

  return (
    <section className="status-playground" aria-label="useSse demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · useSse</p>
          <h2>React <code>useSse</code> + status</h2>
          <p className="status-playground-lead">
            Pass <code>{'{ client: api }'}</code> — no <code>FetchProvider</code> required. Status: <code>connecting</code> → <code>connected</code> → <code>disconnected</code> / <code>error</code>.
          </p>
        </div>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" disabled={status === 'connecting' || status === 'connected'} onClick={start}>Connect</button>
        <button type="button" className="status-chip tone-rate" disabled={status === 'disconnected'} onClick={stop}>close()</button>
      </div>
      <p className="status-playground-result">
        status: <strong>{status}</strong>
        {errorText && <span> · {errorText}</span>}
      </p>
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
