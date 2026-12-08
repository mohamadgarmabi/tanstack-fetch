import { createFetchError, isFetchError } from './fetch-error'
import type { SseEvent, SseHandlers, SseSubscription } from './types'

/**
 * Cross-tab SSE sharing for the `sse-shared` plugin.
 *
 * Every tab (and every subscriber in a tab) that listens to the same stream joins one hub.
 * Hubs queue on a Web Lock named after the stream: the holder is the leader and opens the
 * real connection; it relays open / event / error / close over a BroadcastChannel to the
 * other tabs. When the leader's last subscriber leaves (or the tab closes) the browser
 * releases the lock and the next tab in the queue reconnects, resuming from the last event id.
 * A stream that can't resume (a POST with a body and no `id:` lines) is not sent again: every
 * tab gets an `SseLeaderLostError` instead, so the server doesn't restart (and bill) the answer.
 *
 * No worker file: everything runs in normal tabs, so getToken, refresh-token, interceptors,
 * sse-resume, mocks and DevTools keep working unchanged.
 */

type Relay =
  | { type: 'start' }
  | { type: 'open' }
  | { type: 'event'; event: SseEvent<unknown> }
  | { type: 'error'; error: SerializedError }
  | { type: 'close' }
  | { type: 'hello' }

type SerializedError = {
  name: string
  message: string
  status?: number
  code?: string
  body?: unknown
}

type LockManagerLike = {
  request: (
    name: string,
    options: { signal?: AbortSignal },
    callback: () => Promise<unknown>,
  ) => Promise<unknown>
}

/** Opens the real connection (leader only). `lastEventId` resumes after a handover. */
type OpenStream = (
  handlers: SseHandlers<unknown>,
  lastEventId: string | undefined,
) => SseSubscription

type ShareOptions = {
  /**
   * Whether a new leader may send the request again when no event carried an `id:`.
   * True for GET streams (repeating them is harmless); false for streams with a body.
   */
  reconnectWithoutId?: boolean
}

type Hub = {
  add: (handlers: SseHandlers<unknown>) => () => void
}

const PREFIX = 'tanstack-fetch:sse:'
/**
 * After the stream fails or the server ends it, the leader holds the lock this long so the
 * other tabs get the relayed error/close before one of them could win the lock and reconnect.
 */
const END_GRACE_MS = 250
const LEADER_LOST = 'SseLeaderLostError'

const getLocks = (): LockManagerLike | undefined =>
  (globalThis as { navigator?: { locks?: LockManagerLike } }).navigator?.locks

const canShare = () => typeof BroadcastChannel === 'function' && Boolean(getLocks())

const serializeError = (error: unknown): SerializedError => {
  if (isFetchError(error))
    return {
      name: error.name,
      message: error.message,
      status: error.status,
      code: error.code,
      body: error.body,
    }
  if (error instanceof Error) return { name: error.name, message: error.message }
  return { name: 'Error', message: String(error) }
}

const deserializeError = (error: SerializedError): Error => {
  if (error.name === 'FetchError' && error.status !== undefined)
    return createFetchError({
      ok: false,
      status: error.status,
      error: {
        status: error.status,
        code: error.code ?? 'UNKNOWN',
        message: error.message,
        body: error.body,
      },
      headers: new Headers(),
    })
  const result = new Error(error.message)
  result.name = error.name
  return result
}

/** Stable key: the same request in any tab maps to the same lock and channel. */
const stableStringify = (value: unknown): string => {
  if (value instanceof Headers) return stableStringify(Object.fromEntries(value.entries()))
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify((value as never)[key])}`)
      .join(',')}}`
  return JSON.stringify(value) ?? 'null'
}

const createHub = (
  key: string,
  open: OpenStream,
  onEmpty: () => void,
  { reconnectWithoutId = true }: ShareOptions = {},
): Hub => {
  const name = PREFIX + key
  const subscribers = new Set<SseHandlers<unknown>>()
  const channel = new BroadcastChannel(name)
  const stopQueue = new AbortController()
  let isOpen = false
  /** Some tab already sent the request: a new leader would be sending it again. */
  let started = false
  let finished = false
  let lastEventId: string | undefined
  let stopLeading: ((ended: boolean) => void) | undefined

  /** `ended`: the stream itself failed or finished, so no other tab should reconnect. */
  const teardown = (ended: boolean) => {
    if (finished) return
    finished = true
    subscribers.clear()
    stopQueue.abort()
    stopLeading?.(ended)
    channel.close()
    onEmpty()
  }

  const each = (run: (handlers: SseHandlers<unknown>) => void) => {
    for (const handlers of [...subscribers]) run(handlers)
  }

  const deliver = (message: Relay) => {
    if (finished) return
    switch (message.type) {
      case 'start':
        started = true
        return
      case 'open':
        if (isOpen) return
        isOpen = true
        each((h) => h.onOpen?.())
        return
      case 'event':
        if (message.event.id !== undefined) lastEventId = message.event.id
        each((h) => {
          h.onEvent?.(message.event)
          // A handler may have closed this subscriber, or the whole hub, mid-loop.
          if (subscribers.has(h)) h.onMessage?.(message.event.data, message.event)
        })
        return
      case 'error': {
        const error = deserializeError(message.error)
        const current = [...subscribers]
        teardown(true)
        current.forEach((h) => h.onError?.(error))
        return
      }
      case 'close': {
        const current = [...subscribers]
        teardown(true)
        current.forEach((h) => h.onClose?.())
        return
      }
    }
  }

  // Leader: deliver locally and relay. Follower: deliver what the leader relays.
  const relay = (message: Relay) => {
    channel.postMessage(message)
    deliver(message)
  }

  channel.onmessage = (event: MessageEvent<Relay>) => {
    const message = event.data
    if (message.type === 'hello') {
      // A tab joined late: tell it the request was sent and whether the stream is open.
      if (!stopLeading) return
      channel.postMessage({ type: 'start' } satisfies Relay)
      if (isOpen) channel.postMessage({ type: 'open' } satisfies Relay)
      return
    }
    deliver(message)
  }

  const lead = async () => {
    // The previous leader's error/close may still be in flight on the channel: let it land.
    await new Promise((resolve) => setTimeout(resolve, 0))
    if (finished) return
    if (started && lastEventId === undefined && !reconnectWithoutId) {
      // Sending it again would restart the stream from the top (a new chat answer, billed
      // twice) and append it after what the tabs already show. End it in every tab instead.
      const error = new Error('The tab holding the shared SSE stream closed and it cannot resume')
      error.name = LEADER_LOST
      relay({ type: 'error', error: serializeError(error) })
      // Hold the lock so no queued tab reconnects before the error reaches it.
      await new Promise((resolve) => setTimeout(resolve, END_GRACE_MS))
      return
    }
    relay({ type: 'start' })
    await new Promise<void>((resolve) => {
      let ending = false
      const stream = open(
        {
          onOpen: () => relay({ type: 'open' }),
          onEvent: (event) => relay({ type: 'event', event }),
          onError: (error) => relay({ type: 'error', error: serializeError(error) }),
          // Our own close() is a handover, not the end of the stream for other tabs.
          onClose: () => !ending && relay({ type: 'close' }),
        },
        lastEventId,
      )
      stopLeading = (ended) => {
        ending = true
        stopLeading = undefined
        stream.close()
        if (ended) setTimeout(resolve, END_GRACE_MS)
        else resolve()
      }
    })
  }

  getLocks()!
    .request(name, { signal: stopQueue.signal }, lead)
    .catch(() => {
      // AbortError: this tab left the queue before it became leader.
    })
  channel.postMessage({ type: 'hello' } satisfies Relay)

  return {
    add: (handlers) => {
      subscribers.add(handlers)
      if (isOpen) queueMicrotask(() => subscribers.has(handlers) && handlers.onOpen?.())
      return () => {
        if (!subscribers.delete(handlers)) return
        handlers.onClose?.()
        if (!subscribers.size) teardown(false)
      }
    },
  }
}

/** One hub registry per client: the `sse-shared` plugin's `api.sse` uses this. */
const createSseShare = () => {
  const hubs = new Map<string, Hub>()

  return <T>(
    keyParts: unknown,
    handlers: SseHandlers<T>,
    open: OpenStream,
    signal?: AbortSignal,
    options?: ShareOptions,
  ): SseSubscription | undefined => {
    if (!canShare()) return undefined
    const key = stableStringify(keyParts)
    let hub = hubs.get(key)
    if (!hub) {
      hub = createHub(key, open, () => hubs.delete(key), options)
      hubs.set(key, hub)
    }
    const leave = hub.add(handlers as SseHandlers<unknown>)
    if (signal) {
      if (signal.aborted) leave()
      else signal.addEventListener('abort', leave, { once: true })
    }
    return { close: leave }
  }
}

export { createSseShare, stableStringify }
