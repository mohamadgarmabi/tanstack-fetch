---
name: tanstack-fetch-realtime
description: Implement Server-Sent Events, WebSocket, WebTransport, and NDJSON streaming with tanstack-fetch. Use when building live updates, chat, notifications, streaming AI output, or realtime React/Vue integrations.
---

# tanstack-fetch realtime

## Choose the entry point

- SSE: `tanstack-fetch/sse`
- WebSocket, WebTransport, and NDJSON: `tanstack-fetch/live`
- Framework hooks: `tanstack-fetch/react`, `tanstack-fetch/vue`, `tanstack-fetch/solid`, `tanstack-fetch/svelte`, or `tanstack-fetch/angular`

Do not import `api.sse`, `api.ws`, `api.transport`, or `api.stream` from the slim core entry.

## SSE

```ts
import { createFetch } from "tanstack-fetch/sse";

const api = createFetch({ plugins: ["sse-resume"] });
const stream = api.sse<OrderEvent>("/orders/stream", {
  onMessage: (event) => handleEvent(event),
  onError: (error) => report(error),
});

// Call when the owning view/session is disposed.
stream.close();
```

Use the package's resume support when reconnecting should continue from the last event ID. Prefer the package API over manually managing EventSource when auth headers or request customization are needed.

## WebSocket

```ts
import { createFetch } from "tanstack-fetch/live";

const api = createFetch({ baseUrl: "https://api.example.com" });
const socket = api.ws<Message, { roomId: string }, OutgoingMessage>("/rooms/:roomId", {
  params: { roomId },
  authIn: "query",
  onMessage: (message) => handleMessage(message),
  reconnect: { retries: 5, delayMs: 1000 },
});

socket.send({ text: "hello" });
socket.close();
```

Important:
- Browsers cannot set arbitrary WebSocket headers. If a token is used, explicitly choose `authIn: "query"` or `authIn: "protocol"`.
- Do not silently put credentials in URLs without considering server logging and URL exposure. Follow the application's security policy.
- Node 22+, Bun, and Deno can use Authorization headers by default.
- Reconnection obtains a fresh token; close the connection when its owner is disposed.

## NDJSON

Use `api.stream<T>()` from `tanstack-fetch/live` and consume it as an AsyncIterable. Forward AbortSignal when used with TanStack Query's streamed query support.

## Framework hooks

Use `useSse` and `useWs` from the relevant framework entry. Pass the shared client explicitly when appropriate. Remember that React/Vue `useFetch()` injects the client; it does not perform an HTTP request.

## Checklist

- [ ] Correct entry point
- [ ] Typed path params and message types
- [ ] Explicit browser WebSocket auth strategy
- [ ] Reconnect policy matches product behavior
- [ ] Connection closed on unmount/disposal
- [ ] AbortSignal forwarded for fetch-based streams
- [ ] Errors surfaced and observable
- [ ] Typecheck and tests pass

## References

- https://mohamadgarmabi.github.io/tanstack-fetch/guide/sse
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/websocket
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/vue
