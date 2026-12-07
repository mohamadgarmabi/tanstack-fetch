import { createFetch } from 'tanstack-fetch'
import { createSsrForwardInterceptor, createTraceInterceptor } from 'tanstack-fetch/plugins'
import { useRef, useState } from 'react'

const snippet = `// app/users/page.tsx (Next.js App Router)
import { cookies } from 'next/headers'
import { createFetch } from 'tanstack-fetch'
import { createSsrForwardInterceptor, createTraceInterceptor } from 'tanstack-fetch/plugins'

const createServerApi = async () =>
  createFetch({
    baseUrl: process.env.API_URL!,
    source: 'ssr',
    interceptors: [createSsrForwardInterceptor(), createTraceInterceptor()],
    incoming: async () => ({
      cookie: (await cookies()).toString(),
    }),
  })

await queryClient.query({
  queryKey: ['users'],
  queryFn: async () => (await createServerApi()).get('/users'),
})`

export function NextSsrDemo() {
  const [logs, setLogs] = useState<{ id: number; text: string }[]>([])
  const [busy, setBusy] = useState(false)
  const id = useRef(0)
  const push = (text: string) => setLogs((list) => [{ id: ++id.current, text }, ...list].slice(0, 10))

  const mock =
    (label: string): typeof fetch =>
    async (input, init) => {
      await new Promise((resolve) => setTimeout(resolve, 220))
      const headers = new Headers(init?.headers)
      push(`${label} → ${String(input).replace('https://demo.tanstack-fetch.local', '')} · cookie=${headers.get('cookie') ?? '∅'} · auth=${headers.get('authorization') ?? '∅'} · x-request-id=${headers.get('x-request-id') ?? '∅'}`)
      return new Response(JSON.stringify([{ id: '1', name: 'SSR Ada' }]), { status: 200, headers: { 'content-type': 'application/json' } })
    }

  const server = async () => {
    setBusy(true)
    try {
      const api = createFetch({
        baseUrl: 'https://demo.tanstack-fetch.local',
        source: 'ssr',
        interceptors: [createSsrForwardInterceptor(), createTraceInterceptor()],
        fetch: mock('SSR'),
        incoming: { cookie: 'session=demo-user; theme=dark', authorization: 'Bearer server-token', requestId: 'req-from-next' },
      })
      push('server: createFetch({ source: "ssr", interceptors: [createSsrForwardInterceptor()] })')
      push(`server prefetch ok · ${JSON.stringify(await api.get('/users'))}`)
    } finally {
      setBusy(false)
    }
  }

  const browser = async () => {
    setBusy(true)
    try {
      const api = createFetch({
        baseUrl: 'https://demo.tanstack-fetch.local',
        source: 'browser',
        interceptors: [createSsrForwardInterceptor(), createTraceInterceptor()],
        fetch: mock('Browser'),
        credentials: 'include',
      })
      push('browser: createFetch({ source: "browser" }) — ssr-forward skips')
      push(`client hydrate ok · ${JSON.stringify(await api.get('/users'))}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="status-playground" aria-label="Live Next.js SSR demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · Next.js SSR</p>
          <h2>ssr-forward cookie / auth</h2>
          <p className="status-playground-lead">
            Real <code>createFetch</code> with <code>source: 'ssr'</code> + <code>ssr-forward</code> — watch headers get attached (then skipped in browser).
          </p>
        </div>
        <button type="button" className="status-clear" disabled={busy} onClick={() => setLogs([])}>Clear log</button>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" disabled={busy} onClick={() => void server()}>1 · Server prefetch</button>
        <button type="button" className="status-chip tone-client" disabled={busy} onClick={() => void browser()}>2 · Browser client</button>
      </div>
      <div className="status-log" aria-live="polite">
        <h3>Request log</h3>
        {logs.length ? (
          <ul>{logs.map((entry) => <li key={entry.id} className="kind-handler">{entry.text}</li>)}</ul>
        ) : (
          <p className="status-empty">Run server prefetch to see forwarded Cookie / Authorization.</p>
        )}
      </div>
      <pre className="status-code"><code>{snippet}</code></pre>
    </section>
  )
}
