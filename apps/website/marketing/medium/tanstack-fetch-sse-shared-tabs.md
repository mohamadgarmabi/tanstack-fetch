# One SSE Connection Across Browser Tabs, Without a SharedWorker

A dashboard open in five tabs can create five identical Server-Sent Events connections. Every connection receives the same updates, keeps server resources occupied and consumes part of the browser's connection budget.

With HTTP/1.1, browsers commonly allow only around six concurrent connections per domain across tabs. Long-lived SSE requests can therefore interfere with ordinary API calls.

A SharedWorker is one way to centralize a connection, but it adds a worker script and another runtime boundary. There is another option: let the browser coordinate tabs.

This approach uses two browser APIs:

- **Web Locks API** elects one tab to own a stream.
- **BroadcastChannel** relays events from that tab to the others.

I will use [tanstack-fetch](https://mohamadgarmabi.github.io/tanstack-fetch/) to show what the application code looks like. It is an independent open-source project, not an official TanStack package.

## The architecture

Each tab asks for the same lock associated with a stream. One tab becomes the leader and opens the real HTTP request. Other tabs wait for the lock and listen for messages over BroadcastChannel.

The leader broadcasts open, message, error and close events. When it closes or crashes, the browser releases the lock and grants it to another waiting tab. That tab takes over the connection.

The important separation is this: the transport is shared, but application state is not. Every tab still owns its own React tree and TanStack Query cache.

## Turn it on

Install the client:

```bash
npm install tanstack-fetch@2.3.1
```

Configure the SSE entry with both sharing and resume:

```ts
import { createFetch } from 'tanstack-fetch/sse'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => localStorage.getItem('access_token'),
  plugins: ['sse-resume', 'sse-shared'],
})
```

The component does not need to know which tab is the leader:

```tsx
import { useSse } from 'tanstack-fetch/react'

export function OrdersBadge() {
  const { data, status } = useSse<OrderEvent>('/orders/stream', {
    client: api,
  })

  return <span title={status}>{data?.orderId ?? '—'}</span>
}
```

Every tab can use the same hook. The plugin coordinates the underlying connection.

## What happens to TanStack Query?

Nothing changes about Query's cache ownership. Each tab receives the relayed event and can update its own cache:

```tsx
const queryClient = useQueryClient()

useSse<Order>('/orders/stream', {
  client: api,
  onMessage: (order) => {
    queryClient.setQueryData<Order[]>(['orders'], (current = []) => [
      order,
      ...current.filter((item) => item.id !== order.id),
    ])
  },
})
```

This keeps the transport concern separate from the server-state cache. The browser coordinates the connection; Query remains the data source your components read.

## Leadership handover and event replay

A reconnect is not automatically lossless. To recover events that arrived while the old leader was going away, the server must assign event IDs and support replay after the `Last-Event-ID` cursor.

That is why the example enables `sse-resume` as well. The next leader reconnects from the last event it received, and the server can replay the missing events.

POST-based streams need extra care. Repeating a request body after a leader change could start an operation twice. tanstack-fetch 2.3.1 reports `SseLeaderLostError` for a stream that cannot safely resume, allowing the UI to ask the user whether to retry.

## What is and is not shared?

Equivalent handler-based SSE subscriptions can share a connection. Different paths, query parameters, headers or bodies stay separate.

The plugin does not share ordinary HTTP requests, tRPC calls, WebSocket connections, async-iterator streams or subscriptions with an explicit resume cursor. If Web Locks or BroadcastChannel are unavailable, it falls back to a normal connection per caller.

## Test it yourself

Open the app in two tabs, subscribe to the same stream, and inspect the Network panel. One tab should own the request. Close that tab and verify that the other takes over. If the server supports event replay, confirm that it resumes after the last received event ID.

This pattern fits notifications, order status, dashboards and job progress: any one-way feed that several tabs need to observe.

For the complete implementation, see the [shared SSE connection walkthrough](https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs) and the [SSE guide](https://mohamadgarmabi.github.io/tanstack-fetch/guide/sse#share-one-connection-across-tabs).

- [Install tanstack-fetch on npm](https://www.npmjs.com/package/tanstack-fetch)
- [GitHub repository](https://github.com/mohamadgarmabi/tanstack-fetch)

tanstack-fetch is an independent project, not an official TanStack package.
