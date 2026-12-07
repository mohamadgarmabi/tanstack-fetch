import { createFetch } from 'tanstack-fetch/live'
import type { WsSocket } from 'tanstack-fetch'
import { useEffect, useMemo, useRef, useState } from 'react'

'use client'

/**
 * Real `tanstack-fetch/live` code against in-page mock servers:
 * `ws` → chat over a fake WebSocket, `transport` → game state over fake WebTransport datagrams,
 * `stream` → LLM-style NDJSON over a mock fetch.
 */
type Kind = 'ws' | 'transport' | 'stream'
type LogLine = { id: number; dir: 'in' | 'out' | 'sys'; text: string }
type FakeSocket = {
  readyState: number
  onopen: ((event: Event) => void) | null
  onmessage: ((event: MessageEvent) => void) | null
  onerror: ((event: Event) => void) | null
  onclose: ((event: CloseEvent) => void) | null
  send: (frame: string) => void
  close: () => void
}

const encoder = new TextEncoder()
const TOKENS = ['tanstack-fetch ', 'streams ', 'NDJSON ', 'line ', 'by ', 'line — ', 'POST body, ', 'Authorization ', 'header, ', 'interceptors ', 'and ', 'refresh-token ', 'included.']

const COPY = {
  ws: {
    eyebrow: 'Live demo · WebSocket',
    title: 'useWs — auth + reconnect',
    lead: 'Chat against a mock socket. Send before it opens (queued), then drop the connection: it reconnects and getToken() runs again, so the URL gets a fresh token.',
    snippet: `import { createFetch } from 'tanstack-fetch/live'
import { useWs } from 'tanstack-fetch/react'

const api = createFetch({ baseUrl, getToken })

const ChatRoom = ({ id }: { id: number }) => {
  const { data, status, send, close } = useWs<ChatMessage, { id: number }>('/rooms/:id', {
    client: api,
    params: { id },
    authIn: 'query', // browsers can't send WS headers
    reconnect: { retries: 3, delayMs: 600 },
  })

  return (
    <>
      <p>{status} · {data?.text}</p>
      <button onClick={() => send({ text: 'hi' })}>Send</button>
      <button onClick={close}>Close</button>
    </>
  )
}`,
  },
  transport: {
    eyebrow: 'Live demo · WebTransport',
    title: "useWs({ transport: 'webtransport' })",
    lead: 'Game state streams in as unreliable datagrams (newest value wins). Same API as api.ws: send input back with send().',
    snippet: `import { useWs } from 'tanstack-fetch/react'

const Game = () => {
  const { data: state, status, send } = useWs<GameState, { id: number }, Input>('/game/:id', {
    client: api,
    params: { id: 1 },
    authIn: 'query',
    transport: 'webtransport', // HTTP/3 datagrams
  })

  return (
    <Board dot={state} live={status === 'connected'}
      onBoost={() => send({ boost: 1.5 })} />
  )
}`,
  },
  stream: {
    eyebrow: 'Live demo · NDJSON',
    title: 'api.stream + streamedQuery',
    lead: 'A POST with a body and an Authorization header, read line by line. EventSource cannot do either.',
    snippet: `import {
  experimental_streamedQuery as streamedQuery,
  useQuery,
} from '@tanstack/react-query'

const Answer = ({ prompt }: { prompt: string }) => {
  const { data: tokens = [], fetchStatus, refetch } = useQuery({
    queryKey: ['chat', prompt],
    queryFn: streamedQuery({
      streamFn: ({ signal }) =>
        api.stream<Token>('/chat', { body: { prompt }, signal }),
    }),
    enabled: false,
  })

  return (
    <>
      <button onClick={() => refetch()}>Ask</button>
      <p>{tokens.map((t) => t.text).join('')}</p>
      {fetchStatus === 'fetching' && <span>streaming…</span>}
    </>
  )
}`,
  },
} as const

export function RealtimeDemo({ kind }: { kind: Kind }) {
  const [status, setStatus] = useState('disconnected')
  const [log, setLog] = useState<LogLine[]>([])
  const [url, setUrl] = useState('')
  const [draft, setDraft] = useState('hi')
  const [dot, setDot] = useState({ x: 50, y: 50 })
  const [datagrams, setDatagrams] = useState(0)
  const [answer, setAnswer] = useState('')
  const [request, setRequest] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [gameOpen, setGameOpen] = useState(false)

  const logId = useRef(0)
  const tokenVersion = useRef(0)
  const fakeSocket = useRef<FakeSocket | null>(null)
  const chat = useRef<WsSocket<{ text: string }> | null>(null)
  const game = useRef<WsSocket<{ boost: number }> | null>(null)
  const tick = useRef<ReturnType<typeof setInterval> | null>(null)
  const abort = useRef<AbortController | null>(null)

  const push = (dir: LogLine['dir'], text: string) => setLog((list) => [{ id: (logId.current += 1), dir, text }, ...list].slice(0, 8))
  const getToken = () => `demo-token-v${(tokenVersion.current += 1)}`

  const wsApi = useMemo(
    () =>
      createFetch({
        baseUrl: 'https://demo.tanstack-fetch.dev',
        getToken,
        createWebSocket: (target) => {
          setUrl(target)
          const socket: FakeSocket = {
            readyState: 0,
            onopen: null,
            onmessage: null,
            onerror: null,
            onclose: null,
            send: (frame) => {
              const { text } = JSON.parse(frame) as { text: string }
              setTimeout(() => socket.onmessage?.({ data: JSON.stringify({ user: 'bot', text: `echo: ${text}` }) } as MessageEvent), 350)
            },
            close: () => {
              socket.readyState = 3
            },
          }
          setTimeout(() => {
            socket.readyState = 1
            socket.onopen?.(new Event('open'))
          }, 400)
          fakeSocket.current = socket
          return socket as unknown as WebSocket
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const transportApi = useMemo(
    () =>
      createFetch({
        baseUrl: 'https://demo.tanstack-fetch.dev',
        getToken,
        createWebTransport: (target) => {
          setUrl(target)
          let phase = 0
          let resolveClosed: (info: WebTransportCloseInfo) => void = () => undefined
          const readable = new ReadableStream<Uint8Array>({
            start: (controller) => {
              tick.current = setInterval(() => {
                phase += 0.12
                controller.enqueue(encoder.encode(JSON.stringify({ x: 50 + Math.cos(phase) * 38, y: 50 + Math.sin(phase * 2) * 30 })))
              }, 60)
            },
            cancel: () => {
              if (tick.current) clearInterval(tick.current)
            },
          })
          const writable = new WritableStream<Uint8Array>({
            write: (chunk) => {
              phase += (JSON.parse(new TextDecoder().decode(chunk)) as { boost: number }).boost
            },
          })
          return {
            ready: new Promise<void>((resolve) => setTimeout(resolve, 300)),
            closed: new Promise<WebTransportCloseInfo>((resolve) => (resolveClosed = resolve)),
            datagrams: { readable, writable },
            close: (info: WebTransportCloseInfo) => {
              if (tick.current) clearInterval(tick.current)
              resolveClosed(info)
            },
          } as unknown as WebTransport
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const streamApi = useMemo(
    () =>
      createFetch({
        baseUrl: 'https://demo.tanstack-fetch.dev',
        getToken: () => 'demo-token',
        fetch: async (input, init) => {
          const headers = new Headers(init?.headers)
          setRequest(`${init?.method} ${new URL(String(input)).pathname} · authorization: ${headers.get('authorization')} · accept: ${headers.get('accept')}`)
          let index = 0
          let timer: ReturnType<typeof setInterval> | undefined
          const body = new ReadableStream<Uint8Array>({
            start: (controller) => {
              timer = setInterval(() => {
                if (index >= TOKENS.length) {
                  clearInterval(timer)
                  controller.close()
                  return
                }
                controller.enqueue(encoder.encode(`${JSON.stringify({ text: TOKENS[index] })}\n`))
                index += 1
              }, 110)
            },
            cancel: () => clearInterval(timer),
          })
          return new Response(body, { status: 200, headers: { 'content-type': 'application/x-ndjson' } })
        },
      }),
    [],
  )

  const connectWs = () => {
    chat.current?.close()
    setLog([])
    setStatus('connecting')
    setChatOpen(true)
    chat.current = wsApi.ws<{ user: string; text: string }, { id: number }, { text: string }>('/rooms/:id', {
      params: { id: 7 },
      authIn: 'query',
      reconnect: { retries: 3, delayMs: 600 },
      onOpen: () => {
        setStatus('connected')
        push('sys', 'open')
      },
      onMessage: (message) => push('in', `${message.user}: ${message.text}`),
      onReconnect: (attempt) => {
        setStatus('connecting')
        push('sys', `reconnect #${attempt} — getToken() runs again`)
      },
      onClose: () => {
        setStatus('disconnected')
        push('sys', 'closed')
        chat.current = null
        setChatOpen(false)
      },
    })
  }

  const sendWs = () => {
    if (!chat.current || !draft.trim()) return
    chat.current.send({ text: draft })
    push('out', `me: ${draft}`)
  }

  const dropWs = () => {
    const socket = fakeSocket.current
    if (!socket) return
    push('sys', 'server dropped the connection (1006)')
    socket.readyState = 3
    socket.onclose?.({ code: 1006, reason: 'network' } as CloseEvent)
  }

  const connectTransport = () => {
    game.current?.close()
    setDatagrams(0)
    setStatus('connecting')
    setGameOpen(true)
    game.current = transportApi.transport<{ x: number; y: number }, { id: number }, { boost: number }>('/game/:id', {
      params: { id: 1 },
      authIn: 'query',
      onOpen: () => setStatus('connected'),
      onMessage: (state) => {
        setDot(state)
        setDatagrams((n) => n + 1)
      },
      onClose: () => {
        setStatus('disconnected')
        game.current = null
        setGameOpen(false)
      },
    })
  }

  const ask = async () => {
    abort.current?.abort()
    abort.current = new AbortController()
    setAnswer('')
    setStatus('streaming')
    try {
      for await (const chunk of streamApi.stream<{ text: string }>('/chat', { body: { prompt: 'What does api.stream do?' }, signal: abort.current.signal })) {
        setAnswer((text) => text + chunk.text)
      }
      setStatus('done')
    } catch {
      setStatus('stopped')
    }
  }

  useEffect(
    () => () => {
      chat.current?.close()
      game.current?.close()
      abort.current?.abort()
      if (tick.current) clearInterval(tick.current)
    },
    [],
  )

  const connected = status === 'connected' || status === 'streaming'
  const copy = COPY[kind]

  return (
    <section className="status-playground realtime-demo" aria-label={copy.title}>
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">{copy.eyebrow}</p>
          <h2>{copy.title}</h2>
          <p className="status-playground-lead">{copy.lead}</p>
        </div>
      </header>

      <div className="live-query-actions">
        {kind === 'ws' && (
          <>
            <button type="button" className="status-chip tone-ok" disabled={chatOpen} onClick={connectWs}>Connect</button>
            <input className="realtime-input" aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} disabled={!chatOpen} onKeyDown={(e) => e.key === 'Enter' && sendWs()} />
            <button type="button" className="status-chip tone-client" disabled={!chatOpen} onClick={sendWs}>Send</button>
            <button type="button" className="status-chip tone-auth" disabled={status !== 'connected'} onClick={dropWs}>Drop connection</button>
            <button type="button" className="status-chip tone-rate" disabled={!chatOpen} onClick={() => chat.current?.close()}>Close</button>
          </>
        )}
        {kind === 'transport' && (
          <>
            <button type="button" className="status-chip tone-ok" disabled={gameOpen} onClick={connectTransport}>Connect</button>
            <button type="button" className="status-chip tone-client" disabled={!connected} onClick={() => game.current?.send({ boost: 1.5 })}>send({'{ boost }'})</button>
            <button type="button" className="status-chip tone-rate" disabled={!gameOpen} onClick={() => game.current?.close()}>Close</button>
          </>
        )}
        {kind === 'stream' && (
          <>
            <button type="button" className="status-chip tone-ok" disabled={connected} onClick={() => void ask()}>Ask</button>
            <button type="button" className="status-chip tone-rate" disabled={!connected} onClick={() => abort.current?.abort()}>Stop</button>
          </>
        )}
      </div>

      <p className="status-result" data-busy={connected ? '1' : '0'}>
        status: <strong>{status}</strong>
        {kind !== 'stream' && url && (<><br />url: {url}</>)}
        {kind === 'transport' && datagrams > 0 && <> · {datagrams} datagrams</>}
        {kind === 'stream' && request && (<><br />{request}</>)}
      </p>

      {kind === 'ws' && log.length > 0 && (
        <ul className="realtime-log">
          {log.map((line) => (
            <li key={line.id} data-dir={line.dir}>{line.text}</li>
          ))}
        </ul>
      )}
      {kind === 'transport' && (
        <div className="realtime-field" aria-hidden="true">
          <span className="realtime-dot" style={{ left: `${dot.x}%`, top: `${dot.y}%` }} />
        </div>
      )}
      {kind === 'stream' && answer && <p className="realtime-answer">{answer}</p>}

      <pre className="status-code"><code>{copy.snippet}</code></pre>
    </section>
  )
}
