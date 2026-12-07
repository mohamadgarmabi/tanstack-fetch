import { useEffect, useRef, useState } from 'react'

interface ConsoleStep {
  call: string
  method: 'GET' | 'POST' | 'WS'
  path: string
  status: string
  tone: 'ok' | 'error' | 'refresh'
  time: string
  result: string
  type: string
  /** Waterfall bar: start offset and width, in % of the timeline. */
  start: number
  width: number
  pendingStatus?: string
  pendingText?: string
}

const steps: ConsoleStep[] = [
  {
    method: 'GET',
    path: '/users',
    call: "api.get<User[]>('/users', { signal })",
    status: '200',
    tone: 'ok',
    time: '42ms',
    result: "[{ id: '1', name: 'Ada' }, …]",
    type: 'User[]',
    start: 0,
    width: 14,
  },
  {
    method: 'GET',
    path: '/me',
    call: "api.get<User>('/me')",
    status: '200',
    tone: 'refresh',
    time: '96ms',
    result: "{ id: 'u_1' } · retried once",
    type: 'User',
    start: 8,
    width: 30,
    pendingStatus: '401',
    pendingText: 'token expired → refreshing…',
  },
  {
    method: 'GET',
    path: '/admin',
    call: "api.get('/admin')",
    status: '403',
    tone: 'error',
    time: '18ms',
    result: "{ status: 403, code: 'HTTP_ERROR', body }",
    type: 'FetchError',
    start: 16,
    width: 8,
  },
  {
    method: 'POST',
    path: '/files',
    call: "api.upload('/files', { file, onUploadProgress })",
    status: '201',
    tone: 'ok',
    time: '1.2s',
    result: "{ id: 'f_91', size: '2.4MB' }",
    type: 'Upload',
    start: 24,
    width: 56,
  },
  {
    method: 'WS',
    path: '/rooms/:id',
    call: "api.ws<Msg>('/rooms/:id', { params, onMessage })",
    status: '101',
    tone: 'refresh',
    time: 'live',
    result: "{ text: 'hi' } · reconnected, fresh token",
    type: 'WsSocket',
    start: 40,
    width: 60,
    pendingStatus: '1006',
    pendingText: 'dropped → reconnecting…',
  },
]

/** The path every request takes; a packet travels it while a row is in flight. */
const PIPELINE = ['queryFn', 'auth', 'retry', 'fetch', 'server']

const inFlightFor = (step: ConsoleStep | undefined) => (step?.pendingText ? 1800 : 900)

export function HomeHeroConsole() {
  const [shown, setShown] = useState(steps.length)
  const [pending, setPending] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)
  // advance() runs from setTimeout, so it reads the position from a ref, not stale state.
  const shownRef = useRef(steps.length)
  const show = (count: number) => {
    shownRef.current = count
    setShown(count)
  }

  const advance = () => {
    const current = shownRef.current
    if (current >= steps.length) {
      show(0)
      setPending(false)
      timerRef.current = window.setTimeout(advance, 600)
      return
    }
    setPending(true)
    timerRef.current = window.setTimeout(() => {
      setPending(false)
      show(current + 1)
      timerRef.current = window.setTimeout(advance, current + 1 >= steps.length ? 3600 : 1300)
    }, inFlightFor(steps[current]))
  }

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timerRef.current = window.setTimeout(advance, 2400)
    return () => window.clearTimeout(timerRef.current)
  }, [])

  const active = pending ? steps[shown] : steps[shown - 1]
  const done = steps.slice(0, shown)
  const errors = done.filter((step) => step.tone === 'error').length
  const recovered = done.filter((step) => step.tone === 'refresh').length

  return (
    <div className="hero-console">
      <div className="hero-console-bar">
        <span className="hero-console-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="hero-console-title">Network · api.ts</span>
        <span className="hero-console-live">
          <i aria-hidden="true" />
          live
        </span>
      </div>

      {/* Request path diagram: the packet runs while the current row is in flight. */}
      <div className="rq-pipeline" aria-hidden="true">
        <div className="rq-nodes">
          <span className="rq-track">
            {pending && (
              <span
                key={shown}
                className="rq-packet"
                style={{ animationDuration: `${inFlightFor(active)}ms` }}
              />
            )}
          </span>
          {PIPELINE.map((node) => (
            <span
              key={node}
              className="rq-node"
              data-tone={node === 'server' && !pending && active ? active.tone : undefined}
            >
              {node}
            </span>
          ))}
        </div>
        <p className="rq-caption">
          {active ? (
            <>
              <b>{active.method}</b> {active.path} →{' '}
              {pending ? (active.pendingText ?? 'in flight…') : `${active.status} · ${active.type}`}
            </>
          ) : (
            'Waiting for the first request…'
          )}
        </p>
      </div>

      <div className="rq-table" role="table" aria-label="Example requests">
        <div className="rq-row rq-head" role="row">
          <span role="columnheader">Request</span>
          <span role="columnheader">Status</span>
          <span role="columnheader" className="rq-col-type">
            Type
          </span>
          <span role="columnheader" className="rq-col-wf">
            Waterfall
          </span>
          <span role="columnheader" className="rq-time">
            Time
          </span>
        </div>
        {steps.map((step, index) => {
          const isDone = index < shown
          const isPending = pending && index === shown
          return (
            <div
              key={step.call}
              role="row"
              className={`rq-row${isDone ? ' is-done' : ''}${isPending ? ' is-pending' : ''}`}
              data-tone={step.tone}
            >
              <span role="cell" className="rq-name">
                <span className="rq-method">{step.method}</span>
                <span className="rq-call">
                  <code>{step.call}</code>
                  <code className="rq-result">
                    {isDone ? step.result : isPending ? (step.pendingText ?? 'in flight…') : ' '}
                  </code>
                </span>
              </span>
              <span role="cell" className="rq-status">
                {isDone ? step.status : isPending ? (step.pendingStatus ?? '···') : '—'}
              </span>
              <span role="cell" className="rq-col-type">
                {isDone ? step.type : ''}
              </span>
              <span role="cell" className="rq-col-wf">
                <span
                  className="rq-bar"
                  style={{
                    left: `${step.start}%`,
                    width: isDone || isPending ? `${step.width}%` : '0%',
                    transitionDuration: isPending ? `${inFlightFor(step)}ms` : '0ms',
                  }}
                />
              </span>
              <span role="cell" className="rq-time">
                {isDone ? step.time : ''}
              </span>
            </div>
          )
        })}
      </div>

      <div className="hero-console-foot">
        <span>
          <b>{shown}</b>/{steps.length} requests
        </span>
        <span>
          <b>{errors}</b> FetchError
        </span>
        <span>
          <b>{recovered}</b> recovered
        </span>
        <span className="rq-legend" aria-hidden="true">
          <i data-tone="ok" />
          data
          <i data-tone="error" />
          error
          <i data-tone="refresh" />
          retried
        </span>
      </div>
    </div>
  )
}
