import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isFetchError } from '../src'
import { createSseTestClient } from './helpers'

/** FIFO Web Locks stand-in (Node 20 has no navigator.locks). Two clients = two tabs. */
const createFakeLocks = () => {
  const queues = new Map<string, Array<() => void>>()
  const held = new Set<string>()
  const next = (name: string) => {
    const waiting = queues.get(name)?.shift()
    if (waiting) waiting()
    else held.delete(name)
  }
  return {
    request: (name: string, options: { signal?: AbortSignal }, callback: () => Promise<unknown>) =>
      new Promise((resolve, reject) => {
        const run = () => {
          held.add(name)
          Promise.resolve()
            .then(callback)
            .then(resolve, reject)
            .finally(() => next(name))
        }
        if (!held.has(name)) return run()
        const queue = queues.get(name) ?? []
        queue.push(run)
        queues.set(name, queue)
        options.signal?.addEventListener('abort', () => {
          queues.set(
            name,
            (queues.get(name) ?? []).filter((item) => item !== run),
          )
          reject(new DOMException('aborted', 'AbortError'))
        })
      }),
  }
}

/** An SSE response the test pushes events into. */
const createStream = () => {
  const encoder = new TextEncoder()
  let controller!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start: (c) => {
      controller = c
    },
  })
  return {
    response: () =>
      new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
    push: (id: number, data: unknown) =>
      controller.enqueue(encoder.encode(`id: ${id}\ndata: ${JSON.stringify(data)}\n\n`)),
    /** A chat-style token with no `id:` line, so there is nothing to resume from. */
    token: (data: unknown) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)),
    end: () => controller.close(),
  }
}

const tick = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms))

describe('sse-shared plugin', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { locks: createFakeLocks() })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens one connection for two tabs and delivers to both', async () => {
    const stream = createStream()
    const fetchA = vi.fn().mockResolvedValue(stream.response())
    const fetchB = vi.fn()
    const tabA = createSseTestClient(fetchA, { plugins: ['sse-shared'] })
    const tabB = createSseTestClient(fetchB, { plugins: ['sse-shared'] })
    const a: number[] = []
    const b: number[] = []
    const openB = vi.fn()

    const subA = tabA.sse<{ n: number }>('/orders', { onMessage: (d) => a.push(d.n) })
    await tick()
    const subB = tabB.sse<{ n: number }>('/orders', {
      onMessage: (d) => b.push(d.n),
      onOpen: openB,
    })
    await tick()
    stream.push(1, { n: 1 })
    stream.push(2, { n: 2 })
    await tick()

    expect(fetchA).toHaveBeenCalledTimes(1)
    expect(fetchB).not.toHaveBeenCalled()
    expect(a).toEqual([1, 2])
    expect(b).toEqual([1, 2])
    expect(openB).toHaveBeenCalledTimes(1) // late joiner learns the stream is open
    subA.close()
    subB.close()
  })

  it('shares one connection between subscribers in the same tab', async () => {
    const stream = createStream()
    const fetchImpl = vi.fn().mockResolvedValue(stream.response())
    const api = createSseTestClient(fetchImpl, { plugins: ['sse-shared'] })
    const first: number[] = []
    const second: number[] = []

    const s1 = api.sse<{ n: number }>('/orders', { onMessage: (d) => first.push(d.n) })
    const s2 = api.sse<{ n: number }>('/orders', { onMessage: (d) => second.push(d.n) })
    await tick()
    stream.push(1, { n: 1 })
    await tick()

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(first).toEqual([1])
    expect(second).toEqual([1])
    s1.close()
    s2.close()
  })

  it('hands over to the next tab, resuming with Last-Event-ID', async () => {
    const first = createStream()
    const second = createStream()
    const fetchA = vi.fn().mockResolvedValue(first.response())
    const fetchB = vi.fn().mockResolvedValue(second.response())
    const tabA = createSseTestClient(fetchA, { plugins: ['sse-shared'] })
    const tabB = createSseTestClient(fetchB, { plugins: ['sse-shared'] })
    const b: number[] = []

    const subA = tabA.sse('/orders', { onMessage: () => undefined })
    await tick()
    const subB = tabB.sse<{ n: number }>('/orders', { onMessage: (d) => b.push(d.n) })
    await tick()
    first.push(7, { n: 7 })
    await tick()

    subA.close() // leader tab leaves
    await tick()
    expect(fetchB).toHaveBeenCalledTimes(1)
    const headers = new Headers((fetchB.mock.calls[0]?.[1] as RequestInit).headers)
    expect(headers.get('last-event-id')).toBe('7')

    second.push(8, { n: 8 })
    await tick()
    expect(b).toEqual([7, 8])
    subB.close()
  })

  it('does not send a POST stream without ids again when the leader leaves', async () => {
    const first = createStream()
    const fetchA = vi.fn().mockResolvedValue(first.response())
    const fetchB = vi.fn().mockImplementation(async () => createStream().response())
    const tabA = createSseTestClient(fetchA, { plugins: ['sse-shared'] })
    const tabB = createSseTestClient(fetchB, { plugins: ['sse-shared'] })
    let text = ''
    const errors: Error[] = []
    const body = { prompt: 'Say hello' }

    const subA = tabA.sse<string>('/chat', { body, onMessage: () => undefined })
    await tick()
    tabB.sse<string>('/chat', {
      body,
      onMessage: (token) => (text += token),
      onError: (error) => errors.push(error as Error),
    })
    await tick()
    first.token('Hello')
    first.token(' there')
    await tick()

    subA.close() // leader tab closes mid-answer
    await tick(400)

    expect(fetchB).not.toHaveBeenCalled() // the answer is not requested (and billed) twice
    expect(text).toBe('Hello there')
    expect(errors).toHaveLength(1)
    expect(errors[0]?.name).toBe('SseLeaderLostError')
  })

  it('still resumes a POST stream that sends ids', async () => {
    const first = createStream()
    const second = createStream()
    const fetchA = vi.fn().mockResolvedValue(first.response())
    const fetchB = vi.fn().mockResolvedValue(second.response())
    const tabA = createSseTestClient(fetchA, { plugins: ['sse-shared'] })
    const tabB = createSseTestClient(fetchB, { plugins: ['sse-shared'] })
    const b: number[] = []
    const body = { prompt: 'Say hello' }

    const subA = tabA.sse('/chat', { body, onMessage: () => undefined })
    await tick()
    const subB = tabB.sse<{ n: number }>('/chat', { body, onMessage: (d) => b.push(d.n) })
    await tick()
    first.push(3, { n: 3 })
    await tick()

    subA.close()
    await tick()
    expect(fetchB).toHaveBeenCalledTimes(1)
    const init = fetchB.mock.calls[0]?.[1] as RequestInit
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('last-event-id')).toBe('3')

    second.push(4, { n: 4 })
    await tick()
    expect(b).toEqual([3, 4])
    subB.close()
  })

  it('relays a FetchError to every tab and does not reconnect', async () => {
    const fetchA = vi
      .fn()
      .mockResolvedValue(Response.json({ message: 'Unauthorized' }, { status: 401 }))
    const fetchB = vi.fn()
    const tabA = createSseTestClient(fetchA, { plugins: ['sse-shared'] })
    const tabB = createSseTestClient(fetchB, { plugins: ['sse-shared'] })
    const errors: unknown[] = []

    // Both tabs subscribe before the leader's request resolves.
    tabA.sse('/orders', { onMessage: () => undefined, onError: (e) => errors.push(e) })
    tabB.sse('/orders', { onMessage: () => undefined, onError: (e) => errors.push(e) })
    await tick(60)

    expect(errors).toHaveLength(2)
    expect(errors.every((e) => isFetchError(e) && e.status === 401)).toBe(true)
    expect(fetchB).not.toHaveBeenCalled()
  })

  it('tells every tab when the server ends the stream', async () => {
    const stream = createStream()
    const tabA = createSseTestClient(vi.fn().mockResolvedValue(stream.response()), {
      plugins: ['sse-shared'],
    })
    const tabB = createSseTestClient(vi.fn(), { plugins: ['sse-shared'] })
    const closeA = vi.fn()
    const closeB = vi.fn()

    tabA.sse('/orders', { onMessage: () => undefined, onClose: closeA })
    await tick()
    tabB.sse('/orders', { onMessage: () => undefined, onClose: closeB })
    await tick()
    stream.end()
    await tick()

    expect(closeA).toHaveBeenCalledTimes(1)
    expect(closeB).toHaveBeenCalledTimes(1)
  })

  it('keeps streams with different params or query apart', async () => {
    const fetchImpl = vi.fn().mockImplementation(async () => createStream().response())
    const api = createSseTestClient(fetchImpl, { plugins: ['sse-shared'] })

    const s1 = api.sse('/orders', { query: { shop: 1 }, onMessage: () => undefined })
    const s2 = api.sse('/orders', { query: { shop: 2 }, onMessage: () => undefined })
    await tick()

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    s1.close()
    s2.close()
  })

  it('falls back to a normal connection without Web Locks', async () => {
    vi.stubGlobal('navigator', {})
    const fetchImpl = vi.fn().mockImplementation(async () => createStream().response())
    const api = createSseTestClient(fetchImpl, { plugins: ['sse-shared'] })

    const s1 = api.sse('/orders', { onMessage: () => undefined })
    const s2 = api.sse('/orders', { onMessage: () => undefined })
    await tick()

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    s1.close()
    s2.close()
  })

  it('does nothing without the plugin', async () => {
    const fetchImpl = vi.fn().mockImplementation(async () => createStream().response())
    const api = createSseTestClient(fetchImpl)

    const s1 = api.sse('/orders', { onMessage: () => undefined })
    const s2 = api.sse('/orders', { onMessage: () => undefined })
    await tick()

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    s1.close()
    s2.close()
  })
})
