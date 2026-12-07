# Polling Is Not the Only Way to Keep React Data Fresh

A dashboard can ask the server for the same list every five seconds. That is polling. It is easy to understand, but it also sends requests when nothing has changed and delays updates until the next timer fires.

When a backend already supports Server-Sent Events (SSE), the server can push changes to the browser. The interesting design question is not how to open a stream. It is how to keep that stream from becoming a second, competing source of state.

For a React app that already uses TanStack Query, I keep three responsibilities separate:

1. HTTP loads the authoritative snapshot.
2. SSE delivers changes after the snapshot.
3. TanStack Query remains the cache that components read from.

The examples use [tanstack-fetch](https://mohamadgarmabi.github.io/tanstack-fetch/), an independent TypeScript project built to work with TanStack Query. It is not an official TanStack package.

## Start with the HTTP snapshot

Install the client and Query:

```bash
npm install tanstack-fetch @tanstack/react-query
```

The SSE entry keeps the normal HTTP methods and adds `api.sse()`:

```ts
import { createFetch } from 'tanstack-fetch/sse'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => localStorage.getItem('access_token'),
  plugins: ['sse-resume'],
})
```

This is a browser-only example. In an SSR app, keep browser storage out of server execution and create the client in the correct runtime boundary.

Load the current list with Query:

```ts
import { queryOptions } from '@tanstack/react-query'
import { api } from './api'

type Order = { id: string; status: string }

export const ordersOptions = queryOptions({
  queryKey: ['orders'],
  queryFn: ({ signal }) => api.get<Order[]>('/orders', { signal }),
})
```

Query owns the cache and request lifecycle. Passing its `signal` means an obsolete request can be cancelled.

## Let SSE update the cache

Once the snapshot exists, open the stream. The `enabled` option prevents an event from racing with the first HTTP response:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSse } from 'tanstack-fetch/react'
import { api } from './api'
import { ordersOptions } from './orders'

type OrderEvent =
  | { type: 'order.upserted'; order: Order }
  | { type: 'order.deleted'; orderId: string }

export function useLiveOrders() {
  const queryClient = useQueryClient()
  const query = useQuery(ordersOptions)

  const stream = useSse<OrderEvent>('/orders/stream', {
    client: api,
    enabled: query.data !== undefined,
    onMessage: (message) => {
      if (message.type === 'order.upserted') {
        queryClient.setQueryData<Order[]>(['orders'], (current) => {
          if (!current) return current
          const exists = current.some((order) => order.id === message.order.id)
          return exists
            ? current.map((order) => order.id === message.order.id ? message.order : order)
            : [message.order, ...current]
        })
      }

      if (message.type === 'order.deleted') {
        queryClient.setQueryData<Order[]>(['orders'], (current) =>
          current?.filter((order) => order.id !== message.orderId),
        )
      }
    },
  })

  return { ...query, streamStatus: stream.status, close: stream.close }
}
```

The update is idempotent for an order ID. If the server sends a partial notification rather than a complete order, invalidate the query instead:

```ts
void queryClient.invalidateQueries({ queryKey: ['orders'] })
```

That distinction matters. A client should only construct a cache value when the event contains enough information to do it correctly.

## Reconnect is a data-consistency problem

A socket reconnecting does not mean the browser received every event that happened while it was offline.

The `sse-resume` plugin reconnects after network errors, mid-stream drops, and 5xx responses. It sends the ID of the last event received in the `Last-Event-ID` header. For that to recover missing data, the server must assign ordered event IDs and replay everything after the supplied cursor.

A message can look like this:

```text
id: 1042
data: {"type":"order.upserted","order":{"id":"order_42","status":"shipped"}}

```

If the server cannot replay, reconnect only restores the connection. Fetch a fresh snapshot or invalidate the Query key after reconnect.

The plugin also does not retry 4xx responses. A 401 is an authentication problem, not a transient network failure. Refresh the credential through your auth flow, then open the stream with a valid token.

## Why native EventSource can be a problem

The browser's native `EventSource` API supports `withCredentials`, but it does not expose a general custom headers option. If your API requires a Bearer `Authorization` header, native EventSource cannot attach it.

A fetch-based SSE client can use the same token provider, headers, and interceptors as ordinary HTTP requests. The [MDN EventSource reference](https://developer.mozilla.org/en-US/docs/Web/API/EventSource) documents the native constructor options.

## Keep the transport decision simple

- Use SSE when the server pushes updates and the client does not need to send messages over the same connection.
- Use WebSocket for chat, collaboration, presence, or other bidirectional features.
- Use polling when updates are infrequent and a persistent connection adds more complexity than value.

TanStack Query does not become the stream manager. It remains the cache. SSE is simply the delivery channel that keeps that cache fresh without asking the server over and over.

For the complete implementation, see the [TanStack Query SSE in React tutorial](https://mohamadgarmabi.github.io/tanstack-fetch/blog/tanstack-query-sse-react-live-updates), the [SSE guide](https://mohamadgarmabi.github.io/tanstack-fetch/guide/sse), and the [Last-Event-ID recipe](https://mohamadgarmabi.github.io/tanstack-fetch/recipes/sse-resume).

- [Install tanstack-fetch on npm](https://www.npmjs.com/package/tanstack-fetch)
- [Read the source on GitHub](https://github.com/mohamadgarmabi/tanstack-fetch)

tanstack-fetch is an independent community project, not an official TanStack package.
