---
title: "Share One SSE Connection Across Browser Tabs with Web Locks"
published: false
description: "Avoid duplicate Server-Sent Events connections across tabs. Learn how Web Locks and BroadcastChannel elect a leader tab and relay live events."
tags: react, javascript, webdev, performance
canonical_url: https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs
---

# Share One SSE Connection Across Browser Tabs with Web Locks

A dashboard is often open in more than one tab. If every tab creates its own Server-Sent Events (SSE) connection, the browser and server receive several copies of the same stream.

That is wasteful, but there is also a browser-level consequence: with HTTP/1.1, browsers commonly limit a domain to around six concurrent connections across tabs. Long-lived SSE requests can occupy that budget and leave ordinary API requests waiting.

You can coordinate tabs without a SharedWorker. The browser already provides two useful primitives:

- **Web Locks API**: elect one tab to own a resource.
- **BroadcastChannel**: send messages from that tab to the others.

This article walks through the approach and a small implementation using [tanstack-fetch](https://mohamadgarmabi.github.io/tanstack-fetch/), an independent community project, not an official TanStack package.

## The simple version: one connection per tab

A typical React hook opens a stream wherever it is mounted:

```tsx
const stream = useSse<OrderEvent>('/orders/stream', { client: api })
```

If the same dashboard is open in four tabs, each tab may open the same request. Each stream receives identical events and consumes a connection for its lifetime.

HTTP/2 reduces the connection-limit problem, but it does not remove duplicate server subscriptions or duplicate event processing.

## Why not always use SharedWorker?

A SharedWorker can own one connection for several tabs, but it introduces another runtime boundary:

- You need to ship and resolve a worker script.
- Bundler and deployment setups differ.
- Functions such as token providers and interceptors cannot simply be transferred to the worker.
- Browser support needs consideration, particularly on mobile.

A tab-based leader avoids moving the HTTP client into another execution context.

## Elect one leader with Web Locks

Every tab requests the same named lock for a given stream. The browser grants it to one tab; the others wait.

The leader opens the real SSE connection. It broadcasts connection state and received events through a BroadcastChannel. Followers subscribe to that channel and deliver events to their local listeners.

When the leader closes or crashes, the browser releases its lock. A waiting tab becomes the next leader and opens the stream.

## Enable it with tanstack-fetch

Install the package:

```bash
npm install tanstack-fetch@2.3.1
```

Configure the shared-stream plugin alongside resume support:

```ts
import { createFetch } from 'tanstack-fetch/sse'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => localStorage.getItem('access_token'),
  plugins: ['sse-resume', 'sse-shared'],
})
```

Your component API stays the same:

```tsx
import { useSse } from 'tanstack-fetch/react'

export function OrdersBadge() {
  const { data, status } = useSse<OrderEvent>('/orders/stream', {
    client: api,
  })

  return <span title={status}>{data?.orderId ?? '—'}</span>
}
```

Each tab still has its own React tree and TanStack Query cache. The shared connection only changes how events arrive. Each tab can update its own cache in its event handler.

## What happens when the leader disappears?

For streams with event IDs, combine sharing with resume support. The next leader reconnects using the last event ID it received. Your server must support replay after the Last-Event-ID cursor; reconnecting alone cannot recover events that the server does not retain.

There is an important safety case: a POST-based stream with a request body must not be blindly replayed when leadership changes. Repeating it could start the operation twice. In tanstack-fetch 2.3.1, a stream that cannot safely resume reports a `SseLeaderLostError` to subscribers instead of silently replaying the POST. The UI can then offer an explicit retry.

## What gets shared?

The plugin shares equivalent handler-based SSE subscriptions. Streams with different paths, query parameters, headers or bodies remain separate. Ordinary HTTP requests, tRPC calls, WebSocket connections and async-iterator streams are not turned into shared requests.

If Web Locks or BroadcastChannel are unavailable, the client falls back to a normal connection per caller. This keeps the feature progressive rather than making it a hard browser requirement.

## How to verify it

1. Open your app in two browser tabs.
2. Start the same SSE subscription in both.
3. Inspect the Network panel. Only the leader should own the network request.
4. Close the leader tab.
5. Confirm that the remaining tab takes over and resumes when the server supports event replay.

## When should you use this?

Use shared SSE when multiple tabs need the same one-way live feed, such as order status, notifications, dashboards or job progress. Keep separate streams when each tab has different parameters or a distinct user action.

The key idea is that **one browser tab owns the transport, while every tab keeps its own application state**.

Read the full [shared SSE connection guide](https://mohamadgarmabi.github.io/tanstack-fetch/guide/sse#share-one-connection-across-tabs), the [implementation walkthrough](https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs), and the [SSE resume recipe](https://mohamadgarmabi.github.io/tanstack-fetch/recipes/sse-resume).

- [Install tanstack-fetch on npm](https://www.npmjs.com/package/tanstack-fetch)
- [Explore the source on GitHub](https://github.com/mohamadgarmabi/tanstack-fetch)

tanstack-fetch is an independent open-source project and is not affiliated with TanStack.
