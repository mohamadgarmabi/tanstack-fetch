import { createFetch, isFetchError, parseRetryAfter } from 'tanstack-fetch'
import { createStatusInterceptor } from 'tanstack-fetch/plugins'
import { useCallback, useMemo, useRef, useState } from 'react'

type Tone = 'ok' | 'auth' | 'client' | 'rate' | 'server'
type LogEntry = { id: number; kind: 'handler' | 'result' | 'error'; text: string }

const STATUS_BUTTONS: { status: number; label: string; tone: Tone }[] = [
  { status: 200, label: '200 OK', tone: 'ok' },
  { status: 400, label: '400', tone: 'client' },
  { status: 401, label: '401', tone: 'auth' },
  { status: 403, label: '403', tone: 'auth' },
  { status: 404, label: '404', tone: 'client' },
  { status: 405, label: '405', tone: 'client' },
  { status: 408, label: '408', tone: 'client' },
  { status: 409, label: '409', tone: 'client' },
  { status: 410, label: '410', tone: 'client' },
  { status: 413, label: '413', tone: 'client' },
  { status: 415, label: '415', tone: 'client' },
  { status: 422, label: '422', tone: 'client' },
  { status: 429, label: '429', tone: 'rate' },
  { status: 451, label: '451', tone: 'client' },
  { status: 418, label: '418 → 4xx', tone: 'client' },
  { status: 503, label: '503', tone: 'server' },
]

const IDLE = 'Tap a status — real createFetch + mock fetch'

const mockFetch: typeof fetch = async (input) => {
  const url = String(input)
  const match = url.match(/\/status\/(\d+)/)
  const status = match ? Number(match[1]) : 200
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (status === 429) headers['retry-after'] = '3'
  if (status >= 200 && status < 300) return new Response(JSON.stringify({ ok: true, path: url }), { status, headers })
  return new Response(JSON.stringify({ code: `HTTP_${status}`, message: `Mock response ${status}` }), { status, headers })
}

const snippet = `const api = createFetch({
  interceptors: [
    createStatusInterceptor({
      401: () => logout(),
      429: ({ context }) => {
        const waitMs = parseRetryAfter(context.response?.headers)
        // show toast / backoff…
      },
      '4xx': ({ status }) => console.warn('4xx', status),
    }),
  ],
})`

export function StatusPlayground() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(IDLE)
  const id = useRef(0)

  const push = useCallback((kind: LogEntry['kind'], text: string) => setLogs((list) => [{ id: ++id.current, kind, text }, ...list].slice(0, 12)), [])

  const api = useMemo(() => {
    const h = (name: string) => ({ status }: { status: number }) => push('handler', `${name} (${status})`)
    return createFetch({
      baseUrl: 'https://demo.tanstack-fetch.local',
      fetch: mockFetch,
      maxRetries: 0,
      interceptors: [
        createStatusInterceptor({
          400: h('onBadRequest'),
          401: h('onUnauthorized'),
          403: h('onForbidden'),
          404: h('onNotFound'),
          405: h('onMethodNotAllowed'),
          408: h('onRequestTimeout'),
          409: h('onConflict'),
          410: h('onGone'),
          413: h('onPayloadTooLarge'),
          415: h('onUnsupportedMediaType'),
          422: h('onUnprocessableEntity'),
          429: ({ status, context }) => {
            const waitMs = parseRetryAfter(context.response?.headers, 1000)
            push('handler', `onTooManyRequests (${status}) · retry after ${waitMs}ms`)
          },
          451: h('onUnavailableForLegalReasons'),
          '4xx': ({ status }) => push('handler', `onClientError / 4xx (${status})`),
          '5xx': ({ status }) => push('handler', `onServerError / 5xx (${status})`),
        }),
      ],
    })
  }, [push])

  const run = async (status: number) => {
    if (busy) return
    setBusy(true)
    setLast(`Calling GET /status/${status}…`)
    try {
      const data = await api.get<{ ok: boolean }>(`/status/${status}`, {})
      setLast(`Success · ${JSON.stringify(data)}`)
      push('result', `get(/status/${status}) → data`)
    } catch (error) {
      if (isFetchError(error)) {
        setLast(`FetchError · ${error.status} · ${error.code} · ${error.message}`)
        push('error', `threw FetchError ${error.status} (${error.code})`)
      } else {
        setLast('Unexpected error')
        push('error', 'threw unexpected error')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="status-playground" aria-label="Live status handler playground">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · real createFetch</p>
          <h2>Trigger HTTP statuses</h2>
          <p className="status-playground-lead">
            Mock <code>fetch</code> returns the code you click. Handlers fire before <code>FetchError</code> is thrown — including <strong>429</strong> with <code>Retry-After</code>.
          </p>
        </div>
        <button type="button" className="status-clear" disabled={busy} onClick={() => { setLogs([]); setLast(IDLE) }}>Clear log</button>
      </header>
      <div className="status-grid">
        {STATUS_BUTTONS.map((item) => (
          <button key={item.status} type="button" className={`status-chip tone-${item.tone}${busy ? ' busy' : ''}`} disabled={busy} onClick={() => void run(item.status)}>
            {item.label}
          </button>
        ))}
      </div>
      <p className="status-result" data-busy={busy ? '1' : '0'}>{last}</p>
      <div className="status-panels">
        <div className="status-log" aria-live="polite">
          <h3>Event log</h3>
          {logs.length ? (
            <ul>{logs.map((entry) => <li key={entry.id} className={`kind-${entry.kind}`}>{entry.text}</li>)}</ul>
          ) : (
            <p className="status-empty">Handlers and throws show up here.</p>
          )}
        </div>
        <pre className="status-code"><code>{snippet}</code></pre>
      </div>
    </section>
  )
}
