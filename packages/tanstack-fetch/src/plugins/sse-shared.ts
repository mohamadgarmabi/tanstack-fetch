import type { HttpInterceptor } from '../types'

/**
 * Share each SSE stream across browser tabs: one tab holds the connection, the others
 * receive its events over a BroadcastChannel (no worker file). A marker: `api.sse` with
 * handlers (and `useSse`) checks for it by name. HTTP, tRPC, `api.ws` and `api.stream`
 * are never shared.
 */
const createSseSharedInterceptor = (): HttpInterceptor => ({
  name: 'sse-shared',
  order: 0,
})

export { createSseSharedInterceptor }
