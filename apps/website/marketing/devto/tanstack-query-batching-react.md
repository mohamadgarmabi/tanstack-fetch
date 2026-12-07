---
title: "Does TanStack Query Batch API Requests? Use Pacer in React"
published: false
description: "TanStack Query deduplicates same-key requests, not unrelated HTTP calls. Learn to batch events with useAsyncBatcher and send typed payloads through tanstack-fetch."
tags: react, typescript, webdev, tanstackquery
canonical_url: https://mohamadgarmabi.github.io/tanstack-fetch/blog/tanstack-pacer-tanstack-query-tanstack-fetch
---

# Does TanStack Query batch API requests?

If you have several components calling APIs at nearly the same time, it is natural to ask whether TanStack Query can combine those requests into one network call.

The short answer: **TanStack Query deduplicates matching in-flight queries, but it does not merge unrelated query functions into one bulk HTTP request.**

That distinction is important:

- **Request deduplication:** multiple observers using the same query key can share the same in-flight request.
- **API batching:** the client collects several items and sends them together to a server endpoint designed to accept a batch.
- **Debouncing:** wait until input settles before starting work.
- **Queuing:** run individual jobs with a concurrency limit.

These patterns solve different problems. This guide shows where TanStack Query, TanStack Pacer, and [tanstack-fetch](https://mohamadgarmabi.github.io/tanstack-fetch/) fit. tanstack-fetch is an independent open-source project, not an official TanStack package.

## Install the tools

For a React application:

```bash
npm install @tanstack/react-query @tanstack/react-pacer tanstack-fetch
```

Create a small HTTP client:

```ts
import { createFetch } from 'tanstack-fetch'

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
})
```

The client returns parsed response data on success and throws a typed `FetchError` for HTTP failures. That makes it a straightforward transport for a TanStack Query `queryFn`, a mutation, or a Pacer batch function.

## What TanStack Query does, and what it does not do

A query key identifies a piece of server state:

```tsx
type User = { id: string; name: string }

const usersQuery = useQuery({
  queryKey: ['users'],
  queryFn: ({ signal }) => api.get<User[]>('/users', { signal }),
})
```

If several components observe the same query key while its request is already in flight, Query can share that request. A different key represents different data and normally runs its own query function.

That is not the same as sending this:

```json
{
  "events": [
    { "type": "click", "at": 1730000000000 },
    { "type": "page_view", "at": 1730000000100 }
  ]
}
```

as one request to a bulk endpoint. The server must explicitly support that payload, and something in the application must collect the individual events before sending them.

## Batch events with TanStack Pacer

Batching is useful for analytics, read receipts, audit events, and other workloads where several small items can be processed by one server operation.

The `useAsyncBatcher` hook collects items until the batch reaches a maximum size or the configured quiet period elapses:

```tsx
import { useAsyncBatcher } from '@tanstack/react-pacer'
import { api } from './api'

type AnalyticsEvent = {
  type: string
  at: number
  properties?: Record<string, unknown>
}

export function useAnalyticsBatcher() {
  const batcher = useAsyncBatcher(
    (events: AnalyticsEvent[]) =>
      api.post('/analytics/events/batch', {
        body: { events },
        signal: batcher.getAbortSignal() ?? undefined,
      }),
    {
      maxSize: 20,
      wait: 1_000,
    },
    (state) => ({
      pending: state.size,
      isExecuting: state.isExecuting,
    }),
  )

  return {
    track: (event: AnalyticsEvent) => batcher.addItem(event),
    flush: () => batcher.flush(),
    pending: batcher.state.pending,
    isSending: batcher.state.isExecuting,
  }
}
```

This example assumes the backend exposes `POST /analytics/events/batch` and accepts an `{ events }` payload. Twenty events can become one HTTP request, but only because the server endpoint understands that contract. The client cannot turn an arbitrary endpoint into a batch API.

The batcher also exposes state and a manual `flush()`, which is useful when the application needs to send pending work before a user leaves a screen. Its default unmount cleanup cancels pending work and aborts active work, so do not treat it as a durable queue. Persist events separately if losing one is unacceptable.

An async batcher does not guarantee that two batch executions will be serialized. If a later batch can start before the previous one finishes and ordering matters, put the batches behind a queue or serialize them in your application. Failed items are exposed for recovery, but they are not automatically re-added to the next batch.

See the [TanStack Pacer async batching guide](https://tanstack.com/pacer/latest/docs/framework/react/guides/async-batching) and the [useAsyncBatcher API](https://tanstack.com/pacer/latest/docs/framework/react/reference/functions/useAsyncBatcher) for lifecycle, error and retry behavior.

## When batching is the wrong tool

| Requirement | Better fit |
| --- | --- |
| Several components need the same resource | TanStack Query with a shared query key |
| One request should contain many events | Pacer `useAsyncBatcher` + a batch endpoint |
| Every item needs its own request, but concurrency must be limited | Pacer `useAsyncQueuer` |
| Only the latest search value matters | Debounce the value used in the query key |
| Calls must stay under a provider quota | Rate limiting |

For example, do not batch file uploads if the API expects one upload request per file and you need progress or per-file failure handling. A queue with a concurrency limit is usually a better fit.

## Keep the Query cache separate from transport

After a batch succeeds, decide what the response means for cached server state.

If the response contains the complete updated resource, update the relevant Query cache entry with `queryClient.setQueryData`. If it only confirms that something changed, invalidate the affected key and let the next query return the authoritative state.

The responsibilities stay clear:

- TanStack Query owns server-state caching and query lifecycle.
- TanStack Pacer decides when a batch should execute.
- tanstack-fetch sends the HTTP request and exposes typed data and errors.

## Try it in your project

- [tanstack-fetch documentation](https://mohamadgarmabi.github.io/tanstack-fetch/)
- [TanStack Query integration guide](https://mohamadgarmabi.github.io/tanstack-fetch/guide/tanstack-query)
- [TanStack Pacer + Query tutorial](https://mohamadgarmabi.github.io/tanstack-fetch/blog/tanstack-pacer-tanstack-query-tanstack-fetch)
- [Install tanstack-fetch from npm](https://www.npmjs.com/package/tanstack-fetch)
- [GitHub repository](https://github.com/mohamadgarmabi/tanstack-fetch)

The key idea: Query deduplicates matching work; Pacer batches items; tanstack-fetch transports the resulting request.
