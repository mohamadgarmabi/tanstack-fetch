import { createFetch } from 'tanstack-fetch/sse'
import { useEffect, useMemo, useRef, useState } from 'react'

type Tick = { n: number }
type Attempt = { conn: number; sentId: string | null; firstServed: number; end: string }

const TOTAL = 24
const encoder = new TextEncoder()
const cells = Array.from({ length: TOTAL }, (_, i) => i + 1)

const snippet = `import { createFetch } from 'tanstack-fetch/sse'

const api = createFetch({ baseUrl: '/api' })
let lastEventId: string | undefined

const connect = () =>
  api.sse<Tick>('/events', {
    lastEventId, // sent as the Last-Event-ID header
    onEvent: (event) => {
      lastEventId = event.id ?? lastEventId
      render(event.data)
    },
    // mid-stream drop: reconnect from the last processed id
    onError: () => setTimeout(connect, 1000),
  })

connect()`

export function SseResumeDemo() {
  const [resume, setResume] = useState(true)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('Idle')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [received, setReceived] = useState<Record<number, number[]>>({})

  const conn = useRef(0)
  const lastId = useRef<string | undefined>(undefined)
  const resumeRef = useRef(resume)
  resumeRef.current = resume
  const cutCurrent = useRef<(() => void) | null>(null)
  const sub = useRef<{ close: () => void } | null>(null)
  const reconnect = useRef<ReturnType<typeof setTimeout> | null>(null)

  const api = useMemo(() => {
    // Simulated server: honours Last-Event-ID, streams ids after it, one every 450 ms.
    const mockFetch: typeof fetch = async (_url, init) => {
      const sentId = new Headers(init?.headers).get('last-event-id')
      let n = sentId ? Number(sentId) : 0
      conn.current += 1
      const thisConn = conn.current
      setAttempts((list) => [...list, { conn: thisConn, sentId, firstServed: n + 1, end: 'live' }])
      let timer: ReturnType<typeof setInterval> | null = null
      const stopTimer = () => {
        if (timer) clearInterval(timer)
        timer = null
      }
      const body = new ReadableStream<Uint8Array>({
        start: (controller) => {
          const fail = (error: Error) => {
            stopTimer()
            try {
              controller.error(error)
            } catch {
              // already closed
            }
          }
          cutCurrent.current = () => fail(new TypeError('network connection lost (simulated)'))
          init?.signal?.addEventListener('abort', () => fail(new DOMException('Aborted', 'AbortError')))
          timer = setInterval(() => {
            n += 1
            controller.enqueue(encoder.encode(`id: ${n}\ndata: {"n":${n}}\n\n`))
            if (n >= TOTAL) {
              stopTimer()
              controller.close()
            }
          }, 450)
        },
        cancel: stopTimer,
      })
      return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } })
    }
    return createFetch({ baseUrl: 'https://simulated.local', fetch: mockFetch })
  }, [])

  const markEnd = (end: string) => setAttempts((list) => (list.length ? [...list.slice(0, -1), { ...list[list.length - 1], end }] : list))

  const connect = () => {
    setStatus(`Connecting${resumeRef.current && lastId.current ? ` · Last-Event-ID: ${lastId.current}` : ''}…`)
    sub.current = api.sse<Tick>('/events', {
      lastEventId: resumeRef.current ? lastId.current : undefined,
      onOpen: () => setStatus('Live'),
      onEvent: (event) => {
        if (!event.id) return
        const id = Number(event.id)
        const current = conn.current
        setReceived((map) => ({ ...map, [id]: [...(map[id] ?? []), current] }))
        lastId.current = event.id
      },
      onError: () => {
        markEnd('dropped')
        sub.current = null
        setStatus('Connection lost · reconnecting in 1s')
        reconnect.current = setTimeout(connect, 1000)
      },
      onClose: () => {
        markEnd(lastId.current === String(TOTAL) ? 'complete' : 'closed')
        sub.current = null
        setRunning(false)
        setStatus(lastId.current === String(TOTAL) ? 'Stream complete' : 'Closed')
      },
    })
  }

  const reset = () => {
    if (reconnect.current) clearTimeout(reconnect.current)
    reconnect.current = null
    sub.current?.close()
    sub.current = null
    setRunning(false)
    conn.current = 0
    setAttempts([])
    setReceived({})
    lastId.current = undefined
    setStatus('Idle')
  }

  const start = () => {
    reset()
    setRunning(true)
    connect()
  }

  useEffect(
    () => () => {
      if (reconnect.current) clearTimeout(reconnect.current)
      sub.current?.close()
    },
    [],
  )

  const duplicates = Object.values(received).reduce((sum, list) => sum + list.length - 1, 0)
  const uniqueCount = Object.keys(received).length

  return (
    <section className="status-playground sse-resume" aria-label="SSE resume demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · SSE resume</p>
          <h2>Drop the connection. Lose nothing.</h2>
          <p className="status-playground-lead">
            Real <code>tanstack-fetch/sse</code> client. The server is <strong>simulated in your browser</strong>: it reads <code>Last-Event-ID</code> and continues after it. Start the stream, cut the connection mid-way, and watch the ids.
          </p>
        </div>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" disabled={running} onClick={start}>Start stream</button>
        <button type="button" className="status-chip tone-server" disabled={!running} onClick={() => cutCurrent.current?.()}>Cut connection</button>
        <button type="button" className="status-chip" onClick={reset}>Reset</button>
        <label className="sse-resume-toggle">
          <input checked={resume} onChange={(e) => setResume(e.target.checked)} type="checkbox" disabled={running} />
          Send Last-Event-ID on reconnect
        </label>
      </div>
      <p className="status-result" data-busy={running ? '1' : '0'} role="status" aria-live="polite">{status}</p>
      <div className="sse-resume-stats">
        <span>Received <strong>{uniqueCount}</strong> / {TOTAL}</span>
        <span>Connections <strong>{attempts.length}</strong></span>
        <span className={duplicates > 0 ? 'bad' : undefined}>Duplicates <strong>{duplicates}</strong></span>
      </div>
      <ol className="sse-resume-grid" aria-label="Event ids received">
        {cells.map((id) => {
          const hits = received[id]
          const dup = (hits?.length ?? 0) > 1
          return (
            <li key={id} className={`${hits ? `conn-${(hits[0] - 1) % 4}` : 'empty'}${dup ? ' dup' : ''}`} title={hits ? `id ${id} · connection ${hits.join(', ')}` : `id ${id} · not yet`}>
              {id}
              {dup && <sup>×{hits.length}</sup>}
            </li>
          )
        })}
      </ol>
      {attempts.length > 0 && (
        <ol className="sse-resume-timeline" aria-label="Connection timeline">
          {attempts.map((a) => (
            <li key={a.conn} className={`conn-${(a.conn - 1) % 4}`}>
              <strong>#{a.conn}</strong>
              <code>Last-Event-ID: {a.sentId ?? '—'}</code>
              <span>server starts at id {a.firstServed}</span>
              <em data-end={a.end}>{a.end}</em>
            </li>
          ))}
        </ol>
      )}
      <pre className="status-code"><code>{snippet}</code></pre>
    </section>
  )
}
