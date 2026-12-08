// Typecheck-only: the core snippets on apps/website/content/examples/real-world.md.
import {
  createFetch,
  isAbortError,
  isFetchError,
  parseRetryAfter,
  type NoParams,
} from 'tanstack-fetch'
import {
  createAuthInterceptor,
  createRefreshTokenInterceptor,
  createRetryIdempotentInterceptor,
  createStatusInterceptor,
} from 'tanstack-fetch/plugins'
import { createFetch as createSseFetch } from 'tanstack-fetch/sse'
import { createFetch as createLiveFetch } from 'tanstack-fetch/live'
import { createMocks } from 'tanstack-fetch/mock'
import { useSse } from 'tanstack-fetch/react'

declare const auth: {
  token?: string
  expiresAt?: number
  refresh: () => Promise<void>
  logout: () => void
}
declare const signal: AbortSignal
declare const file: File

type User = { id: number; name: string }
type Post = { id: number; liked: boolean; likes: number }
type Order = { id: string; status: 'new' | 'paid' | 'shipped' }
type SignUp = { email: string; password: string }

export const api = createFetch({
  baseUrl: 'https://api.example.com',
  interceptors: [
    createAuthInterceptor({ getToken: () => auth.token }),
    createRefreshTokenInterceptor({
      refresh: () => auth.refresh(),
      before: { getExpiresAt: () => auth.expiresAt, skewMs: 30_000 },
      onRefreshFailed: () => auth.logout(),
    }),
    createStatusInterceptor({
      429: ({ context }) => ({
        action: 'retry',
        delayMs: parseRetryAfter(context.response?.headers, 1_000),
      }),
    }),
    createRetryIdempotentInterceptor(),
  ],
})

export const check = async () => {
  await api.get<User[]>('/users', { query: { q: 'ada' }, signal })
  await api.post<{ id: string }, NoParams, SignUp>('/users', {
    body: { email: 'a', password: 'b' },
  })
  await api.put<Post>('/posts/:id/like', { params: { id: 1 }, body: { liked: true } })
  await api.post('/payments', {
    body: { orderId: '1', amount: 10 },
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    interceptors: { eject: ['retry-idempotent'] },
  })
  await api.get<User[]>('/reports', { query: { range: '7d' }, signal, timeoutMs: 15_000 })

  const files = createSseFetch({ baseUrl: 'https://api.example.com', getToken: () => auth.token })
  const controller = new AbortController()
  await files.upload<{ id: string }>('/videos', {
    file,
    signal: controller.signal,
    onUploadProgress: ({ progress }) => Math.round((progress ?? 0) * 100),
  })

  const error: unknown = null
  if (isAbortError(error)) return (error as Error).name === 'TimeoutError'
  if (isFetchError(error) && error.status === 422) return error.body
}

const live = createSseFetch({
  baseUrl: 'https://api.example.com',
  getToken: () => auth.token,
  plugins: ['sse-resume'],
})

export const useOrders = (ready: boolean) =>
  useSse<Order>('/orders/stream', {
    client: live,
    enabled: ready,
    onMessage: (order) => order.id,
  })

export const mocked = createLiveFetch({
  baseUrl: 'https://api.example.com',
  mocks: createMocks({
    enabled: true,
    delayMs: 250,
    routes: [
      {
        method: 'GET',
        path: '/invoices/:id',
        handler: ({ params }) => ({ id: params.id, total: 42 }),
      },
      {
        method: 'POST',
        path: '/users',
        handler: () => Response.json({ errors: { email: 'Already taken' } }, { status: 422 }),
      },
      {
        path: '/orders/stream',
        sse: true,
        // eslint-disable-next-line no-restricted-syntax -- generators need function syntax
        handler: async function* ({ signal }) {
          for (let n = 1; !signal?.aborted; n++) {
            yield { id: String(n), status: 'new' }
            await new Promise((r) => setTimeout(r, 1_000))
          }
        },
      },
    ],
  }),
})
