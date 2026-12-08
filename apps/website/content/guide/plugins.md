---
title: Plugins & interceptors
description: Built-in tanstack-fetch plugins — trace, ssr-forward, retry, sse-resume, sse-shared — plus custom interceptors and refresh-token.
---

# Plugins & interceptors

![Named plugin and interceptor pipeline](/images/docs-plugins.png)

## Built-in plugins

| Plugin             | Factory (`tanstack-fetch/plugins`)   | Role                                                                                               |
| ------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `trace`            | `createTraceInterceptor()`           | Adds `x-request-id`                                                                                |
| `ssr-forward`      | `createSsrForwardInterceptor()`      | Forwards cookies / auth on the server                                                              |
| `retry-idempotent` | `createRetryIdempotentInterceptor()` | Retries safe methods on retryable statuses                                                         |
| `sse-resume`       | `createSseResumeInterceptor()`       | Drops heartbeats; reconnects after drops / 5xx with `Last-Event-ID`                                |
| `sse-shared`       | `createSseSharedInterceptor()`       | One SSE connection per stream across tabs ([details](/guide/sse#share-one-connection-across-tabs), [tutorial](/blog/share-sse-connection-across-tabs)) |

```ts
import { createFetch } from 'tanstack-fetch'
import {
  createRetryIdempotentInterceptor,
  createSseResumeInterceptor,
  createSsrForwardInterceptor,
  createTraceInterceptor,
} from 'tanstack-fetch/plugins'

createFetch({
  interceptors: [
    createTraceInterceptor(),
    createSsrForwardInterceptor(),
    createRetryIdempotentInterceptor(),
    createSseResumeInterceptor(),
  ],
})
```

`tanstack-fetch/sse`, `/live`, `/trpc` and framework providers also accept the string shorthand `plugins: ['trace', 'ssr-forward', 'retry-idempotent', 'sse-resume', 'sse-shared']`.

## Named interceptors

```ts
api.use('locale', {
  order: 25,
  onRequest: (context) => {
    context.request.headers.set('accept-language', 'fa')
    return { action: 'continue', context }
  },
})

api.eject('locale')
```

## Interceptor hooks

| Hook                                                                        | When                                                                                                                                     |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `onRequest`                                                                 | Before every request, and before every SSE / WebSocket / WebTransport / NDJSON connect (auth, headers)                                   |
| `onResponse` / `onResponseError`                                            | HTTP response (also `api.stream` headers)                                                                                                |
| `onRequestError`                                                            | Network failure                                                                                                                          |
| `onSseOpen` / `onSseEvent` / `onSseError` / `onSseReconnect` / `onSseClose` | `api.sse` lifecycle. `onSseError` runs for failed opens, network errors and mid-stream drops; returning `{ action: 'retry' }` reconnects |
| `onLiveOpen`                                                                | `api.ws` / `api.transport` connected, or `api.stream` response opened                                                                    |
| `onLiveMessage`                                                             | Every live message: `context.message.direction` is `'in'` or `'out'`                                                                     |
| `onLiveClose`                                                               | Once per connection; `context.error` is set when it ended abnormally                                                                     |

`context.meta.transport` tells live connections apart: `'websocket' | 'webtransport' | 'ndjson'`.

`context.meta.state` is a plain object shared by every retry attempt of one HTTP request. Use it for per-call flags, e.g. "already refreshed".

```ts
api.use('live-log', {
  onLiveMessage: (context) => {
    console.log(context.meta.transport, context.message.direction, context.message.data)
    return { action: 'continue', context }
  },
})
```

## Per-request control

```ts
await api.get('/admin', {
  interceptors: {
    use: [extraInterceptor],
    eject: ['retry-idempotent'],
  },
})
```

## Match filters

Interceptors can `match` on `operation`, `method`, `pathPrefix`, or `status`.

Decision actions: `continue` · `skip` · `retry` · `short-circuit` · `drop`.

See [Refresh token recipe](/recipes/refresh-token) for a real 401 → refresh → retry interceptor.
