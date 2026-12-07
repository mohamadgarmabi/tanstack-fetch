import { createFetch, isFetchError } from 'tanstack-fetch'
import { createDevtools, mountDevtools, type DevtoolsKindFlags } from 'tanstack-fetch/devtools'
import { createFetch as createLiveFetch } from 'tanstack-fetch/live'
import { createAuthInterceptor, createSsrForwardInterceptor, createTraceInterceptor } from 'tanstack-fetch/plugins'
import { createFetch as createSseFetch } from 'tanstack-fetch/sse'
import { createTRPCFetch } from 'tanstack-fetch/trpc'
import { useEffect, useRef, useState } from 'react'

type Tick = { n: number; at: string }

const encoder = new TextEncoder()
const FLAG_KEYS: (keyof DevtoolsKindFlags)[] = ['http', 'sse', 'ssr', 'trpc', 'ws', 'stream']

const build = (setLog: (text: string) => void) => {
  let sseTimer: ReturnType<typeof setInterval> | null = null
  const clearSseTimer = () => {
    if (sseTimer) {
      clearInterval(sseTimer)
      sseTimer = null
    }
  }
  const buildSseStream = () => {
    let n = 0
    return new ReadableStream<Uint8Array>({
      start: (controller) => {
        controller.enqueue(encoder.encode(': connected\n\n'))
        sseTimer = setInterval(() => {
          n += 1
          const payload = JSON.stringify({ n, at: new Date().toISOString() })
          controller.enqueue(encoder.encode(`id: ${n}\nevent: tick\ndata: ${payload}\n\n`))
          if (n >= 5) {
            clearSseTimer()
            controller.close()
          }
        }, 350)
      },
      cancel: () => clearSseTimer(),
    })
  }

  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input)
    await new Promise((r) => setTimeout(r, 80 + Math.random() * 120))
  
    if (url.includes('/orders/stream') || url.includes('/events')) {
      return new Response(buildSseStream(), {
        status: 200,
        headers: {
          'content-type': 'text/event-stream',
          'cache-control': 'no-cache',
        },
      })
    }
  
    if (url.includes('/chat')) {
      let index = 0
      const words = ['Streaming', ' one', ' JSON', ' line', ' at', ' a', ' time.']
      const body = new ReadableStream<Uint8Array>({
        start: (controller) => {
          const timer = setInterval(() => {
            if (index >= words.length) {
              clearInterval(timer)
              controller.close()
              return
            }
            controller.enqueue(encoder.encode(`${JSON.stringify({ text: words[index] })}\n`))
            index += 1
          }, 180)
        },
      })
      return new Response(body, { status: 200, headers: { 'content-type': 'application/x-ndjson' } })
    }
  
    if (url.includes('/api/trpc')) {
      const ok = !(init?.method === 'POST' && url.includes('fail'))
      return new Response(JSON.stringify([{ result: { data: { hello: 'trpc', ok } } }]), {
        status: ok ? 200 : 500,
        headers: { 'content-type': 'application/json' },
      })
    }
  
    if (url.includes('/missing')) {
      return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'Missing' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    }
  
    if (url.includes('/files')) {
      let name = 'demo.png'
      let size = 0
      const body = init?.body
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        const entry = body.get('file')
        if (entry instanceof File) {
          name = entry.name
          size = entry.size
        } else if (typeof Blob !== 'undefined' && entry && typeof entry === 'object' && 'size' in entry) {
          name = 'blob'
          size = (entry as { size: number }).size
        }
      }
      return new Response(
        JSON.stringify({
          id: `up_${Date.now()}`,
          url: `https://cdn.demo.local/avatars/${encodeURIComponent(name)}`,
          name,
          size,
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      )
    }
  
    return new Response(
      JSON.stringify({
        ok: true,
        path: url,
        echo: init?.body ? String(init.body).slice(0, 120) : null,
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json', 'content-length': '96' },
      },
    )
  }
  
  
  const devtools = createDevtools({ http: true, sse: true, ssr: true, trpc: true, ws: true, stream: true, maxEntries: 100 })

  const httpApi = createFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: mockFetch,
    interceptors: [createAuthInterceptor({ getToken: () => 'demo-browser-token' }), createTraceInterceptor(), devtools.interceptor],
    maxRetries: 0,
  })
  const ssrApi = createFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: mockFetch,
    source: 'ssr',
    interceptors: [createTraceInterceptor(), createSsrForwardInterceptor(), devtools.interceptor],
    incoming: { cookie: 'session=demo-ssr', requestId: 'ssr-preview-1' },
    maxRetries: 0,
  })
  const sseApi = createSseFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: mockFetch,
    plugins: ['trace', 'sse-resume'],
    interceptors: [devtools.interceptor],
    getToken: () => 'demo-sse-token',
    maxRetries: 0,
  })

  // Mock socket / session: a few server pushes, echoes what you send, then closes normally.
  const fakeSocket = (onFinish: () => void) => {
    const socket = {
      readyState: 0,
      onopen: null as ((event: Event) => void) | null,
      onmessage: null as ((event: MessageEvent) => void) | null,
      onerror: null as ((event: Event) => void) | null,
      onclose: null as ((event: CloseEvent) => void) | null,
      send: (frame: string) =>
        setTimeout(() => socket.onmessage?.({ data: frame } as MessageEvent), 150),
      close: () => {
        socket.readyState = 3
      },
    }
    let n = 0
    setTimeout(() => {
      socket.readyState = 1
      socket.onopen?.(new Event('open'))
      const timer = setInterval(() => {
        n += 1
        socket.onmessage?.({ data: JSON.stringify({ tick: n }) } as MessageEvent)
        if (n >= 4) {
          clearInterval(timer)
          socket.readyState = 3
          socket.onclose?.({ code: 1000 } as CloseEvent)
          onFinish()
        }
      }, 400)
    }, 200)
    return socket as unknown as WebSocket
  }
  
  
  const liveApi = createLiveFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: mockFetch,
    plugins: ['trace'],
    interceptors: [devtools.interceptor],
    getToken: () => 'demo-live-token',
    maxRetries: 0,
    createWebSocket: () => fakeSocket(() => setLog('WebSocket closed (1000) — see WS tab')),
  })
  const trpcFetch = createTRPCFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: mockFetch,
    plugins: ['trace'],
    interceptors: [devtools.interceptor],
    getToken: () => 'demo-trpc-token',
    maxRetries: 0,
  })
  return { devtools, httpApi, ssrApi, sseApi, liveApi, trpcFetch, clearSseTimer }
}

export function DevtoolsDemo() {
  const [log, setLog] = useState('Ready — open DevTools (Shift+D) and fire a sample.')
  const [busy, setBusy] = useState(false)
  const [flags, setFlags] = useState<DevtoolsKindFlags>({ http: true, sse: true, ssr: true, trpc: true, ws: true, stream: true })
  const ctx = useRef<ReturnType<typeof build> | null>(null)
  const panel = useRef<{ destroy: () => void; open: () => void } | null>(null)
  const sseSub = useRef<{ close: () => void } | null>(null)

  useEffect(() => {
    ctx.current = build(setLog)
    panel.current = mountDevtools({ store: ctx.current.devtools.store, open: true })
    panel.current.open()
    return () => {
      sseSub.current?.close()
      ctx.current?.clearSseTimer()
      panel.current?.destroy()
      panel.current = null
      ctx.current = null
    }
  }, [])

  const guard = (task: () => Promise<void>) => async () => {
    if (busy || !ctx.current) return
    setBusy(true)
    try {
      await task()
    } finally {
      setBusy(false)
    }
  }

  const runHttp = guard(async () => {
    const { httpApi } = ctx.current!
    try {
      const user = await httpApi.get<{ ok: boolean }>('/users/:id', { params: { id: '42' }, query: { page: 1, include: 'profile' } })
      setLog(`HTTP GET ok · ${JSON.stringify(user).slice(0, 80)}`)
      await httpApi.post('/orders', { body: { item: 'gold', qty: 2 } })
      setLog('HTTP GET + POST recorded — inspect in DevTools')
    } catch (error) {
      setLog(isFetchError(error) ? `HTTP error ${error.status}` : 'HTTP failed')
    }
  })
  const runHttpError = guard(async () => {
    try {
      await ctx.current!.httpApi.get('/missing')
    } catch (error) {
      setLog(isFetchError(error) ? `HTTP 404 recorded · ${error.message}` : 'HTTP error recorded')
    }
  })
  const runSsr = guard(async () => {
    try {
      await ctx.current!.ssrApi.get('/me', { query: { from: 'rsc' } })
      setLog('SSR request with cookie forward — see SSR tab + Incoming')
    } catch (error) {
      setLog(isFetchError(error) ? `SSR error ${error.status}` : 'SSR failed')
    }
  })
  const runTrpc = guard(async () => {
    try {
      const response = await ctx.current!.trpcFetch('https://demo.tanstack-fetch.local/api/trpc/hello', { method: 'GET', headers: { 'content-type': 'application/json' } })
      setLog(`tRPC fetch ${response.status} — success path hits onResponse`)
    } catch (error) {
      setLog(error instanceof Error ? error.message : 'tRPC failed')
    }
  })
  const runUpload = guard(async () => {
    try {
      const file = new File(['devtools-demo-upload'], 'avatar.png', { type: 'image/png' })
      const uploaded = await ctx.current!.sseApi.upload<{ id: string; url: string; name: string; size: number }>('/files', { file, fieldName: 'file', fields: { folder: 'avatars', public: true } })
      setLog(`Upload ok · ${uploaded.name} (${uploaded.size} B) · ${uploaded.url}`)
    } catch (error) {
      setLog(isFetchError(error) ? `Upload error ${error.status}` : 'Upload failed')
    }
  })

  const runSse = () => {
    const c = ctx.current
    if (!c) return
    sseSub.current?.close()
    c.clearSseTimer()
    setLog('SSE connecting…')
    sseSub.current = c.sseApi.sse<Tick>('/orders/stream', {
      onOpen: () => setLog('SSE open — event list grows in the detail panel'),
      onMessage: (data) => setLog(`SSE tick #${data.n} · see events list in DevTools`),
      onError: (error) => setLog(isFetchError(error) ? `SSE error ${error.status}` : 'SSE error'),
      onClose: () => {
        setLog('SSE stream closed')
        sseSub.current = null
      },
    })
  }
  const runWs = () => {
    const c = ctx.current
    if (!c) return
    setLog('WebSocket connecting — messages in / out appear in the WS tab')
    c.liveApi.ws('/rooms/:id', { params: { id: 7 }, authIn: 'query' }).send({ text: 'hello from the demo' })
  }
  const runStream = async () => {
    const c = ctx.current
    if (!c) return
    setLog('NDJSON streaming — one entry per line in the Stream tab')
    let text = ''
    for await (const chunk of c.liveApi.stream<{ text: string }>('/chat', { body: { prompt: 'hi' } })) {
      text += chunk.text
      setLog(`NDJSON · ${text}`)
    }
  }

  const toggle = (key: keyof DevtoolsKindFlags) => {
    const next = { ...flags, [key]: !flags[key] }
    setFlags(next)
    ctx.current?.devtools.setFlags(next)
  }

  return (
    <div className="devtools-demo status-playground">
      <p className="status-playground-eyebrow">Alt+Shift+F (⌥⇧F) · WS + Stream tabs (1.8.0) · caller file in list · click graph → Cursor / Zed / VS Code</p>
      <p className="devtools-demo-lead">Simple dock: request list, SSE events and WebSocket / NDJSON messages, and a call graph showing where the request was fired.</p>
      <div className="devtools-demo-flags">
        {FLAG_KEYS.map((key) => (
          <label key={key} className="devtools-demo-flag">
            <input type="checkbox" checked={flags[key]} onChange={() => toggle(key)} />
            {key.toUpperCase()}
          </label>
        ))}
      </div>
      <div className="status-playground-grid">
        <button type="button" className="status-chip tone-ok" disabled={busy} onClick={() => void runHttp()}>HTTP get/post</button>
        <button type="button" className="status-chip tone-client" disabled={busy} onClick={() => void runHttpError()}>HTTP 404</button>
        <button type="button" className="status-chip tone-auth" disabled={busy} onClick={() => void runSsr()}>SSR + cookies</button>
        <button type="button" className="status-chip tone-rate" onClick={runSse}>SSE stream</button>
        <button type="button" className="status-chip tone-client" onClick={runWs}>WebSocket</button>
        <button type="button" className="status-chip tone-auth" onClick={() => void runStream()}>NDJSON stream</button>
        <button type="button" className="status-chip tone-server" disabled={busy} onClick={() => void runTrpc()}>tRPC fetch</button>
        <button type="button" className="status-chip tone-ok" disabled={busy} onClick={() => void runUpload()}>Upload</button>
        <button type="button" className="status-chip" onClick={() => { ctx.current?.devtools.store.clear(); setLog('DevTools cleared') }}>Clear panel</button>
      </div>
      <p className="status-playground-result">{log}</p>
    </div>
  )
}
