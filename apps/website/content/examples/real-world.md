---
title: 'Real-world tanstack-fetch: fixes for common production problems'
description: 'Production tanstack-fetch examples for problems teams hit: search races, 401 refresh storms, 422 form errors, optimistic rollback, 429 rate limits, timeouts, live data, uploads, SSR auth flashes, mocks and API type drift.'
---

# Real-world examples

The [Cookbook](/examples/cookbook) has one example per feature. This page goes the other way: it starts from a problem that breaks production apps and shows how to fix it with `tanstack-fetch` and TanStack Query.

All examples share one client module:

```ts
// src/api.ts
import { createFetch } from 'tanstack-fetch'
import {
  createAuthInterceptor,
  createRefreshTokenInterceptor,
  createRetryIdempotentInterceptor,
  createStatusInterceptor,
} from 'tanstack-fetch/plugins'
import { parseRetryAfter } from 'tanstack-fetch'
import { auth } from './auth'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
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
```

[[toc]]

## 1. Search results flicker or show an older query

**Problem.** A user types `ada`, then `adam`. The `ada` response arrives last and replaces the `adam` results. With plain `fetch` you need an `AbortController` per keystroke and code to ignore late responses.

**Fix.** Put the search term in the `queryKey` and pass Query's `signal`. When the key changes, Query aborts the old request and the old response never reaches the cache.

```tsx
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDeferredValue } from 'react'
import { api } from './api'

type User = { id: number; name: string }

export const useUserSearch = (term: string) => {
  const q = useDeferredValue(term.trim())
  return useQuery({
    queryKey: ['users', 'search', q],
    queryFn: ({ signal }) => api.get<User[]>('/users', { query: { q }, signal }),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData, // keep old rows on screen while typing
    staleTime: 30_000,
  })
}
```

The aborted request rejects with an `AbortError`, not a `FetchError`. Query treats it as a cancellation, so the UI never shows an error for it.

## 2. An expired token sends ten 401s and ten refresh calls

**Problem.** A dashboard starts 10 queries at once just as the access token expires. Each gets a `401` and calls `/auth/refresh`. The refresh token rotates on the first call, so the other nine fail and log the user out.

**Fix.** `createRefreshTokenInterceptor` (in `src/api.ts` above) shares one refresh between parallel requests. It also refreshes 30 seconds before expiry, so most requests never see a `401`. The requests waiting on it retry with the new token. If the refresh fails, `onRefreshFailed` runs once.

```ts
// src/auth.ts: one place owns the token
export const auth = {
  token: localStorage.getItem('access_token') ?? undefined,
  expiresAt: Number(localStorage.getItem('expires_at')) || undefined,
  // Called by the interceptor at most once at a time
  async refresh() {
    const res = await fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
    if (!res.ok) throw new Error('refresh failed')
    const { accessToken, expiresAt } = await res.json()
    auth.token = accessToken
    auth.expiresAt = expiresAt
    localStorage.setItem('access_token', accessToken)
    localStorage.setItem('expires_at', String(expiresAt))
  },
  logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('expires_at')
    window.location.assign('/login')
  },
}
```

`api.ws`, `api.transport` and `api.stream` read the same token on every reconnect. More: [Refresh token recipe](/recipes/refresh-token).

## 3. Server validation errors are lost in a generic toast

**Problem.** The API answers `422` with `{ errors: { email: 'Already taken' } }`, but the form only shows "Request failed".

**Fix.** Every non-2xx response throws a `FetchError` that carries `status` and the parsed `body`. Read the field errors in `onError` and set them on the form.

```tsx
import { useMutation } from '@tanstack/react-query'
import { isFetchError, type NoParams } from 'tanstack-fetch'
import { useForm } from 'react-hook-form'
import { api } from './api'

type SignUp = { email: string; password: string }
type ValidationBody = { errors?: Partial<Record<keyof SignUp, string>> }

export function SignUpForm() {
  const form = useForm<SignUp>()
  const signUp = useMutation({
    mutationFn: (body: SignUp) => api.post<{ id: string }, NoParams, SignUp>('/users', { body }),
    onError: (error) => {
      if (isFetchError(error) && error.status === 422) {
        const { errors = {} } = error.body as ValidationBody
        for (const [field, message] of Object.entries(errors))
          form.setError(field as keyof SignUp, { message })
        return
      }
      form.setError('root', { message: 'Something went wrong. Try again.' })
    },
  })

  return <form onSubmit={form.handleSubmit((values) => signUp.mutate(values))}>{/* … */}</form>
}
```

## 4. A "like" button feels slow, or stays wrong after a failure

**Problem.** Waiting for the server makes the UI feel slow. Updating the UI first leaves it wrong when the request fails.

**Fix.** Update the cache in `onMutate`, roll back in `onError`, and refetch in `onSettled`. The request is an ordinary `api.post` that throws on failure, so rollback runs on any 4xx or 5xx.

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

type Post = { id: number; liked: boolean; likes: number }

export const useToggleLike = (id: number) => {
  const queryClient = useQueryClient()
  const key = ['post', id]

  return useMutation({
    mutationFn: (liked: boolean) =>
      api.put<Post>('/posts/:id/like', { params: { id }, body: { liked } }),
    onMutate: async (liked) => {
      await queryClient.cancelQueries({ queryKey: key }) // in-flight GET is aborted via its signal
      const previous = queryClient.getQueryData<Post>(key)
      queryClient.setQueryData<Post>(
        key,
        (post) => post && { ...post, liked, likes: post.likes + (liked ? 1 : -1) },
      )
      return { previous }
    },
    onError: (_error, _liked, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
```

## 5. Rate limits (429) and flaky gateways

**Problem.** A burst of requests gets `429 Too Many Requests`, and a proxy sometimes returns `502`. Blind retries make the rate limit worse, and retrying a `POST /payments` can charge a customer twice.

**Fix.** Three layers, each with one job:

1. The `429` status handler in `src/api.ts` waits for `Retry-After`, then retries.
2. `createRetryIdempotentInterceptor` retries only `GET`, `HEAD` and `OPTIONS`, and only on `502`, `503` and `504`, with a short backoff.
3. TanStack Query retries other 5xx and network errors a couple of times, and never retries a 4xx, which would fail again anyway.

```ts
import { QueryClient } from '@tanstack/react-query'
import { isFetchError } from 'tanstack-fetch'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx is the caller's fault: retrying will not help
      retry: (count, error) => !(isFetchError(error) && error.status < 500) && count < 2,
    },
  },
})
```

Turn retries off for one call that must never repeat:

```ts
await api.post('/payments', {
  body: { orderId, amount },
  headers: { 'Idempotency-Key': crypto.randomUUID() },
  interceptors: { eject: ['retry-idempotent'] },
})
```

Try the status matrix live: [Playground](/examples/playground).

## 6. A slow report freezes the page, and "cancelled" shows as an error

**Problem.** One endpoint sometimes takes a minute. Users wait without feedback. When they leave the page, the cancelled request shows an error toast.

**Fix.** Set `timeoutMs` per call, and tell a timeout apart from a cancel. Both reject with an `AbortError`-family error, so `isAbortError` matches both and the `name` says which one it is.

```tsx
import { useQuery } from '@tanstack/react-query'
import { isAbortError, isFetchError } from 'tanstack-fetch'

const useReport = (range: string) =>
  useQuery({
    queryKey: ['report', range],
    queryFn: ({ signal }) =>
      api.get<Report>('/reports', { query: { range }, signal, timeoutMs: 15_000 }),
  })

export const describeError = (error: unknown): string | null => {
  if (isAbortError(error))
    return (error as Error).name === 'TimeoutError'
      ? 'The report took too long. Try a smaller range.'
      : null // null = user cancelled, show nothing
  if (isFetchError(error))
    return error.status >= 500 ? 'The server failed. We are on it.' : error.message
  return 'You appear to be offline.'
}
```

## 7. Live data without polling every second

**Problem.** An orders table polls `/orders` every two seconds. That is load on the server and still up to two seconds late.

**Fix.** Load the list once with `useQuery`, then apply server-sent events to the same cache. Add the `sse-resume` plugin: after a dropped connection it reconnects with `Last-Event-ID`, so no event is lost.

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const live = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => auth.token,
  plugins: ['sse-resume'],
})

type Order = { id: string; status: 'new' | 'paid' | 'shipped' }

export function OrdersTable() {
  const queryClient = useQueryClient()
  const orders = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => live.get<Order[]>('/orders', { signal }),
  })

  const stream = useSse<Order>('/orders/stream', {
    client: live,
    enabled: orders.isSuccess, // subscribe after the first load
    onMessage: (order) =>
      queryClient.setQueryData<Order[]>(['orders'], (list = []) => [
        order,
        ...list.filter((o) => o.id !== order.id),
      ]),
  })

  return (
    <>
      <p>Live: {stream.status}</p>
      {/* render orders.data */}
    </>
  )
}
```

The browser's `EventSource` cannot send an `Authorization` header. `api.sse` uses `fetch`, so `getToken` works. See [SSE with auth headers](/recipes/eventsource-auth-headers) and the [live SSE demo](/examples/sse).

## 8. Large uploads with no progress and no cancel

**Problem.** `fetch` has no upload progress. Users drop a 200 MB video and see a spinner with no way to stop it.

**Fix.** `api.upload` reports progress and honors a `signal`. With `useMutation` you also get `isPending` and errors for free.

```tsx
import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { isAbortError } from 'tanstack-fetch'
import { createFetch } from 'tanstack-fetch/sse' // upload lives on the full client

const files = createFetch({ baseUrl: import.meta.env.VITE_API_URL, getToken: () => auth.token })

export function VideoUpload() {
  const [percent, setPercent] = useState(0)
  const controller = useRef<AbortController>()

  const upload = useMutation({
    mutationFn: (file: File) => {
      controller.current = new AbortController()
      return files.upload<{ id: string }>('/videos', {
        file,
        signal: controller.current.signal,
        onUploadProgress: ({ progress }) => setPercent(Math.round((progress ?? 0) * 100)),
      })
    },
    onError: (error) => {
      if (!isAbortError(error)) toast.error('Upload failed')
      setPercent(0)
    },
  })

  return (
    <>
      <input
        type="file"
        accept="video/*"
        onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])}
      />
      {upload.isPending && (
        <>
          <progress value={percent} max={100} /> {percent}%
          <button type="button" onClick={() => controller.current?.abort()}>
            Cancel
          </button>
        </>
      )}
    </>
  )
}
```

Live demo: [Upload](/examples/upload).

## 9. A logged-in page renders logged out, then flashes

**Problem.** In Next.js or Nuxt the server render calls the API without the user's cookie. The HTML shows the logged-out state, then the client refetches and the page jumps.

**Fix.** Use a server client that forwards the incoming cookie, prefetch on the server, and hydrate the cache. The client reuses the data and does not refetch on load.

```tsx
// app/lib/server-api.ts
import { cookies } from 'next/headers'
import { createFetch } from 'tanstack-fetch'
import { createSsrForwardInterceptor } from 'tanstack-fetch/plugins'

export const serverApi = createFetch({
  baseUrl: process.env.API_URL,
  source: 'ssr',
  interceptors: [createSsrForwardInterceptor()],
  incoming: async () => ({ cookie: (await cookies()).toString() }),
})

// app/account/page.tsx
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'

export default async function AccountPage() {
  const queryClient = new QueryClient()
  await queryClient.prefetchQuery({
    queryKey: ['me'],
    queryFn: ({ signal }) => serverApi.get<User>('/me', { signal }),
  })
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Account /> {/* useQuery({ queryKey: ['me'], … }) reads the prefetched data */}
    </HydrationBoundary>
  )
}
```

More: [SSR guide](/guide/ssr) · [Next.js demo](/examples/next-ssr) · [Nuxt demo](/examples/nuxt-ssr).

## 10. The backend is not ready, or tests need a fake API

**Problem.** The frontend waits for endpoints that do not exist yet. Tests mock `fetch` globally and break when the code moves to SSE or WebSocket.

**Fix.** `createMocks` answers matching routes locally and sends the rest to the real API. Errors from a mock behave like real ones, so status handlers and `FetchError` checks get tested too.

```ts
import { createFetch } from 'tanstack-fetch/live'
import { createMocks } from 'tanstack-fetch/mock'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  mocks: createMocks({
    enabled: import.meta.env.VITE_USE_API_MOCK === 'true',
    delayMs: 250,
    routes: [
      // New endpoint, not built yet
      {
        method: 'GET',
        path: '/invoices/:id',
        handler: ({ params }) => ({ id: params.id, total: 42 }),
      },
      // Exercise the 422 path from example 3
      {
        method: 'POST',
        path: '/users',
        handler: () => Response.json({ errors: { email: 'Already taken' } }, { status: 422 }),
      },
      // Live events for example 7
      {
        path: '/orders/stream',
        sse: true,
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
```

More: [Mocking guide](/guide/mocking).

## 11. Frontend types drift from the backend

**Problem.** The API renames `fullName` to `name`. TypeScript does not notice, and the bug reaches production as `undefined`.

**Fix.** Generate the client from the OpenAPI document in CI. A renamed field then fails `tsc`, not the user.

```bash
npx tanstack-fetch generate --spec ./openapi.json --out ./src/api/generated
```

```ts
import { createApi } from './api/generated'

export const backend = createApi({ baseUrl: import.meta.env.VITE_API_URL })

// fully typed params, query, body and response
useQuery({
  queryKey: ['user', id],
  queryFn: ({ signal }) => backend.users.getUser({ params: { id }, signal }),
})
```

Add the command to CI next to `tsc --noEmit` so a changed spec fails the build. More: [OpenAPI CLI](/guide/openapi).

## Checklist

- One shared client module (`createFetch` once), never a client per call.
- Always pass Query's `signal`.
- Branch on `isAbortError` before `isFetchError`. A cancel is not a failure.
- Retry gateway errors on safe methods only. Never retry a 4xx or a payment.
- Refresh tokens through the interceptor so parallel requests share one refresh.
- Mock at the client (`createMocks`), not by patching global `fetch`.
