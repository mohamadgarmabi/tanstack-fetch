---
title: 'Share one SSE connection across browser tabs, no SharedWorker file'
titleTemplate: false
description: 'Ten open tabs mean ten SSE connections, and on HTTP/1.1 the 7th tab hangs. Share one connection across tabs with Web Locks and BroadcastChannel, in one plugin.'
date: 2026-12-08
category: Tutorials
tags: ['SSE', 'React', 'TanStack Query', 'Performance']
cover: /images/blog-sse-shared-cover.jpg
---

# Share one SSE connection across browser tabs, without a SharedWorker file

<p class="blog-meta">December 8, 2026 · SSE · TanStack Query · Performance</p>

![One SSE connection for every tab: tanstack-fetch sse-shared](/images/blog-sse-shared-cover.jpg)

Users keep your dashboard open in several tabs. Each tab opens its own Server-Sent Events stream, so five tabs means five connections that receive the same events. That costs server resources. On HTTP/1.1 it also breaks the app: browsers allow **6 connections per domain, shared by every tab**, so the sixth or seventh tab has no connection left and its requests hang.

The usual fix is a `SharedWorker`, but that brings its own problems. This post shows a different way that needs no worker file, and how to turn it on with one plugin name in [tanstack-fetch](/guide/getting-started) 2.3.0.

[[toc]]

## The problem: one connection per tab

```tsx
// Every tab that renders this opens its own connection
const { data } = useSse<Order>('/orders/stream', { client: api })
```

| Open tabs | SSE connections | HTTP/1.1 connections left for `fetch` (limit 6) |
| --------- | --------------- | ----------------------------------------------- |
| 1         | 1               | 5                                               |
| 4         | 4               | 2                                               |
| 6         | 6               | 0: every other request waits                    |

HTTP/2 raises the limit to about 100 streams per connection, which makes the hang rare. The server still holds one stream per tab, and every tab still parses the same events.

## Why a SharedWorker is harder than it looks

A `SharedWorker` is one script shared by all tabs, so it can hold the only connection. In practice:

- **You ship a worker file.** It has to sit at a stable URL, often copied into `public/`, and every bundler handles worker files a little differently.
- **Chrome for Android has no `SharedWorker`.** You still need a fallback for a large share of mobile users.
- **Your client's functions can't run in the worker.** `getToken`, a refresh-token flow and interceptors are functions, and functions can't be posted to a worker. Every token needs a round trip to a tab.
- **Debugging is harder.** The worker has its own console and its own DevTools target.

## The fix: one plugin name

```bash
npm install tanstack-fetch@2.3.0
```

```ts
import { createFetch } from 'tanstack-fetch/sse'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => localStorage.getItem('access_token'),
  plugins: ['sse-resume', 'sse-shared'],
})
```

Nothing else changes. Components keep calling `useSse` the same way, and every tab and every component on `/orders/stream` now shares one connection.

```tsx
import { useSse } from 'tanstack-fetch/react'

export function OrdersBadge() {
  const { data, status } = useSse<Order>('/orders/stream', { client: api })
  return <span title={status}>{data?.id ?? '—'}</span>
}
```

## How it works: one leader tab

There is no worker. One tab becomes the **leader** and holds the real connection, and the other tabs listen to it.

1. Every tab that subscribes to a stream asks for a [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API) named after that stream. The browser gives it to one tab, and the rest wait in a queue.
2. The tab holding the lock opens the connection, with your `getToken`, interceptors and `sse-resume`, exactly as before.
3. It relays the stream's open, events, error and close over a [`BroadcastChannel`](https://developer.mozilla.org/docs/Web/API/BroadcastChannel). Every other tab delivers them to its own subscribers.
4. When the leader tab closes, crashes or stops listening, the browser releases the lock and gives it to the next tab in the queue. That tab reconnects with `Last-Event-ID` set to the last event it saw, so with `sse-resume` the server resends anything missed.

Handover only resumes when the server sends `id:` lines. A GET stream without ids is just opened again, which is harmless. A stream with a body, like a POST chat answer, is different: sending it again would make the server start the answer over and bill it twice. Since 2.3.1 such a stream is not sent again; every tab gets `onError` with `error.name === 'SseLeaderLostError'`, so you can show a "Connection interrupted. Retry?" message.

```
Tab 1 (leader) ──── GET /orders/stream ────▶ server
   │  BroadcastChannel
   ├──▶ Tab 2
   ├──▶ Tab 3
   └──▶ Tab 4

Tab 1 closes → Tab 2 gets the lock → GET /orders/stream  (Last-Event-ID: 42)
```

Because the connection runs in a normal tab, everything that works for one connection still works: token refresh, status handlers, [mocks](/guide/mocking) and [DevTools](/examples/devtools).

## Each tab keeps its own Query cache

Every tab has its own `QueryClient`, so each tab updates its own cache from the shared events. The code is the same as with one connection:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSse } from 'tanstack-fetch/react'

export function OrdersTable() {
  const queryClient = useQueryClient()
  const orders = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => api.get<Order[]>('/orders', { signal }),
  })

  useSse<Order>('/orders/stream', {
    client: api,
    enabled: orders.isSuccess,
    onMessage: (order) =>
      queryClient.setQueryData<Order[]>(['orders'], (list = []) => [
        order,
        ...list.filter((o) => o.id !== order.id),
      ]),
  })

  return <Table rows={orders.data ?? []} />
}
```

## What is shared, and what is not

| Call                                     | Shared? | Why                                                 |
| ---------------------------------------- | ------- | --------------------------------------------------- |
| `useSse`, `api.sse(path, { onMessage })` | Yes     | Long-lived and identical in every tab               |
| `api.get` / `post` / … and tRPC          | No      | Short requests. Query already dedupes them in a tab |
| `api.ws`, `api.stream`                   | No      | Sending, or tied to one request (an AI prompt)      |
| `for await (… of api.sse(path))`         | No      | The caller owns the iterator                        |
| `api.sse(path, { lastEventId })`         | No      | The caller asked for its own resume point           |

Two calls share a connection only when `path`, `params`, `query`, `headers` and `body` all match, so `/orders/stream?shop=1` and `?shop=2` stay separate.

## Errors and edge cases

- **A 401 or 404 ends the stream for every tab**, as it would for one connection. The leader keeps the lock for a moment so the error reaches the other tabs before one of them could reconnect, so there's no retry storm.
- **The server closes the stream:** every tab gets `onClose`.
- **Two components in the same tab** share the connection too.
- **No Web Locks or `BroadcastChannel`** (server rendering, very old browsers): each call opens a normal connection, as before.

## Size

`sse.js` grows by 0.2KB. The sharing code is a separate 1.25KB gzip file, loaded with `import()` the first time a shared stream starts. Apps without the plugin never download it.

## Try it

1. Add `'sse-shared'` to `plugins`.
2. Open the app in two tabs and check the Network panel: only one tab has a request to your stream.
3. Close that tab. The other tab opens the stream with a `Last-Event-ID` header and keeps receiving events.

No backend yet? A [mocked SSE route](/guide/mocking#server-sent-events) works the same way, because the leader's connection goes through `mocks` like any other request.

## Recap

- One SSE connection per tab wastes server resources, and on HTTP/1.1 it uses up the 6-connection limit.
- `plugins: ['sse-shared']` gives each stream one connection for the whole browser, with no worker file and no other code changes.
- A Web Lock picks the leader tab, `BroadcastChannel` shares its events, and the next tab takes over with `Last-Event-ID`.
- HTTP, tRPC, WebSocket and NDJSON are unchanged.

Related: [SSE guide: share one connection across tabs](/guide/sse#share-one-connection-across-tabs) · [SSE resume](/recipes/sse-resume) · [SSE with auth headers](/recipes/eventsource-auth-headers) · [SSE + TanStack Query live updates](/blog/tanstack-query-sse-react-live-updates) · [Plugins](/guide/plugins)
