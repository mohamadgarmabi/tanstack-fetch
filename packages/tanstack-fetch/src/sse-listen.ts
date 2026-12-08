import { isAbortError } from './fetch-error'
import { sendSse } from './sse-stream'
import { combineSignals } from './utils/signals'
import type { SendSseArgs } from './sse-context'
import type { createSseShare } from 'tanstack-fetch/sse-shared'
import type { RequestOptions, SseEvent, SseHandlers, SseSubscription } from './types'

type SseCallOptions<T> = RequestOptions &
  SseHandlers<T> & {
    lastEventId?: string
  }

const HANDLER_KEYS = [
  'onMessage',
  'onEvent',
  'onOpen',
  'onError',
  'onClose',
  'lastEventId',
] as const

const splitSseOptions = <T>(options?: SseCallOptions<T>) => {
  const handlers: SseHandlers<T> = {}
  const requestOptions: RequestOptions = { ...(options ?? {}) }
  const lastEventId = options?.lastEventId

  for (const key of HANDLER_KEYS) {
    if (key === 'lastEventId') {
      delete (requestOptions as Record<string, unknown>).lastEventId
      continue
    }
    if (options && key in options) {
      ;(handlers as Record<string, unknown>)[key] = options[key]
      delete (requestOptions as Record<string, unknown>)[key]
    }
  }

  if (lastEventId) {
    const headers = new Headers(requestOptions.headers)
    headers.set('last-event-id', lastEventId)
    requestOptions.headers = headers
  }

  return { handlers, requestOptions, lastEventId }
}

const hasSseHandlers = <T>(options?: SseCallOptions<T>) =>
  Boolean(
    options &&
    (options.onMessage || options.onEvent || options.onOpen || options.onError || options.onClose),
  )

const listenSse = <T>(args: SendSseArgs, handlers: SseHandlers<T>): SseSubscription => {
  const controller = new AbortController()
  const signal = combineSignals([args.requestOptions?.signal, controller.signal])

  const run = async () => {
    try {
      for await (const event of sendSse<T>({
        ...args,
        requestOptions: { ...args.requestOptions, signal },
        onStreamOpen: () => handlers.onOpen?.(),
      })) {
        // close() from a handler must stop events already parsed from the same chunk.
        if (signal?.aborted) break
        handlers.onEvent?.(event)
        if (signal?.aborted) break
        handlers.onMessage?.(event.data, event)
      }
      handlers.onClose?.()
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) {
        handlers.onClose?.()
        return
      }
      handlers.onError?.(error)
    }
  }

  void run()

  return {
    close: () => controller.abort(),
  }
}

/**
 * `sse-shared` plugin: one connection per stream across tabs. The hub is loaded on first
 * use, so clients without the plugin ship none of it.
 */
const listenShared = <T>(
  loadShare: () => Promise<ReturnType<typeof createSseShare> | undefined>,
  keyParts: unknown,
  args: SendSseArgs,
  handlers: SseHandlers<T>,
): SseSubscription => {
  const { signal, ...shared } = args.requestOptions ?? {}
  let subscription: SseSubscription | undefined
  let closed = false

  void loadShare().then((share) => {
    if (closed) return
    subscription =
      share?.(
        keyParts,
        handlers,
        (leaderHandlers, resumeId) => {
          const headers = new Headers(shared.headers)
          if (resumeId) headers.set('last-event-id', resumeId)
          return listenSse({ ...args, requestOptions: { ...shared, headers } }, leaderHandlers)
        },
        signal,
        // Repeating a GET is harmless; a request with a body only resumes with Last-Event-ID.
        { reconnectWithoutId: shared.body === undefined },
      ) ?? listenSse(args, handlers)
  })

  return {
    close: () => {
      closed = true
      subscription?.close()
    },
  }
}

const createSseApi = (base: Omit<SendSseArgs, 'path' | 'requestOptions'>) => {
  let sharePromise: Promise<ReturnType<typeof createSseShare> | undefined> | undefined
  const loadShare = () =>
    (sharePromise ??= import('tanstack-fetch/sse-shared').then(
      (module) => module.createSseShare(),
      () => undefined, // chunk failed to load: fall back to a normal connection
    ))

  const sse = (<T>(path: string, options?: SseCallOptions<T>) => {
    const { handlers, requestOptions, lastEventId } = splitSseOptions(options)
    const args: SendSseArgs = {
      path,
      requestOptions,
      client: base.client,
      interceptors: base.interceptors,
    }

    if (hasSseHandlers(options)) {
      // An explicit lastEventId asks for this caller's own resume point, so it is not shared.
      if (!lastEventId && base.interceptors.some((item) => item.name === 'sse-shared')) {
        const { signal: _signal, ...keyOptions } = requestOptions
        return listenShared(
          loadShare,
          [base.client.baseUrl ?? '', path, keyOptions],
          args,
          handlers,
        )
      }
      return listenSse<T>(args, handlers)
    }

    return sendSse<T>(args)
  }) as {
    <T>(
      path: string,
      options: SseCallOptions<T> &
        ({ onMessage: SseHandlers<T>['onMessage'] } | { onEvent: SseHandlers<T>['onEvent'] }),
    ): SseSubscription
    <T>(path: string, options?: SseCallOptions<T>): AsyncIterable<SseEvent<T>>
  }

  return sse
}

export { listenSse, splitSseOptions, hasSseHandlers, createSseApi }
export type { SseCallOptions }
