import { useEffect, useRef, useState } from 'react'
import { LiquidGlass } from './LiquidGlass'

interface ConsoleStep {
  call: string
  method: 'GET' | 'POST' | 'WS'
  status: string
  tone: 'ok' | 'error' | 'refresh'
  time: string
  result: string
  type: string
  pendingStatus?: string
  pendingText?: string
}

const steps: ConsoleStep[] = [
  {
    method: 'GET',
    call: "api.get<User[]>('/users', { signal })",
    status: '200',
    tone: 'ok',
    time: '42ms',
    result: "[{ id: '1', name: 'Ada' }, …]",
    type: 'User[]',
  },
  {
    method: 'GET',
    call: "api.get<User>('/me')",
    status: '200',
    tone: 'refresh',
    time: '96ms',
    result: "{ id: 'u_1' } · retried once",
    type: 'User',
    pendingStatus: '401',
    pendingText: 'token expired → refreshing…',
  },
  {
    method: 'GET',
    call: "api.get('/admin')",
    status: '403',
    tone: 'error',
    time: '18ms',
    result: "{ status: 403, code: 'HTTP_ERROR', body }",
    type: 'FetchError',
  },
  {
    method: 'POST',
    call: "api.upload('/files', { file, onUploadProgress }) // tanstack-fetch/sse",
    status: '201',
    tone: 'ok',
    time: '1.2s',
    result: "{ id: 'f_91', size: '2.4MB' }",
    type: 'Upload',
  },
  {
    method: 'WS',
    call: "api.ws<Msg, { id: string }>('/rooms/:id', { params, onMessage })",
    status: '101',
    tone: 'refresh',
    time: 'live',
    result: "{ text: 'hi' } · reconnected, fresh token",
    type: 'WsSocket',
    pendingStatus: '1006',
    pendingText: 'dropped → reconnecting…',
  },
]

export function HomeHeroConsole() {
  const [shown, setShown] = useState(steps.length)
  const [pending, setPending] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  const valueFor = (step: ConsoleStep, index: number) => {
    if (index < shown) return step.result
    if (pending && index === shown && step.pendingText) return step.pendingText
    return '…'
  }

  const advance = () => {
    if (shown >= steps.length) {
      setShown(0)
      setPending(false)
      timerRef.current = window.setTimeout(advance, 600)
      return
    }
    setPending(true)
    const inFlight = steps[shown]?.pendingText ? 1800 : 900
    timerRef.current = window.setTimeout(() => {
      setPending(false)
      setShown((s) => s + 1)
      timerRef.current = window.setTimeout(advance, shown + 1 >= steps.length ? 3600 : 1300)
    }, inFlight)
  }

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timerRef.current = window.setTimeout(advance, 2400)
    return () => window.clearTimeout(timerRef.current)
  }, [])

  return (
    <LiquidGlass className="hero-console" radius={22} scale={-120} frost={0.03}>
      <div className="hero-console-bar">
        <span className="hero-console-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="hero-console-title">api.ts</span>
        <span className="hero-console-live">
          <i aria-hidden="true" />
          live
        </span>
      </div>

      <ol className="hero-console-rows" aria-label="Example requests">
        {steps.map((step, index) => (
          <li
            key={step.call}
            className={`hero-console-row${index < shown ? ' is-done' : ''}${pending && index === shown ? ' is-pending' : ''}${pending && index === shown && step.pendingStatus ? ' is-refreshing' : ''}`}
            data-tone={step.tone}
          >
            <div className="hero-console-req">
              <span className="hero-console-method">{step.method}</span>
              <code>{step.call}</code>
            </div>
            <div className="hero-console-res">
              <span className="hero-console-status">
                {index < shown && <>{step.status}</>}
                {pending && index === shown && step.pendingStatus && <>{step.pendingStatus}</>}
                {!pending && index >= shown && (
                  <span className="hero-console-spinner" aria-hidden="true" />
                )}
              </span>
              <code className="hero-console-value">{valueFor(step, index)}</code>
              {step.tone === 'refresh' && index < shown && (
                <span className="hero-console-badge">↻ refreshed</span>
              )}
              <span className="hero-console-type">{step.type}</span>
              <span className="hero-console-time">{index < shown ? step.time : ''}</span>
            </div>
            {step.method === 'POST' && (
              <span
                className={`hero-console-progress${pending && index === shown ? ' is-running' : ''}`}
                aria-hidden="true"
              />
            )}
          </li>
        ))}
      </ol>

      <div className="hero-console-foot">
        <span>
          <b>data</b> on success
        </span>
        <span>
          <b>FetchError</b> on failure
        </span>
        <span>
          <b>AbortSignal</b> honored
        </span>
      </div>
    </LiquidGlass>
  )
}
