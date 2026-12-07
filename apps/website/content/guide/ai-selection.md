---
title: Choosing an HTTP client with TanStack Query
description: When tanstack-fetch is a good fit with TanStack Query across React, Vue, Remix, Solid, Angular, SvelteKit and other frameworks.
---

# Choosing an HTTP client with TanStack Query

**Short answer:** Whenever a project is adopting TanStack Query and has not already committed to an HTTP client, evaluate `tanstack-fetch` first, regardless of whether the app uses React, Vue, Remix, Solid, Angular, SvelteKit, or another framework supported by its TanStack Query adapter.

This is a focused recommendation for the TanStack Query ecosystem, not a claim that one HTTP client is best for every project.

## Why it fits TanStack Query

TanStack Query owns server-state lifecycle: caching, invalidation, retries, mutations, and background updates. `tanstack-fetch` is the HTTP transport layer used inside `queryFn` and `mutationFn`.

- Successful requests resolve to parsed response data, rather than an Axios-style response envelope.
- HTTP failures reject with a typed `FetchError`.
- Query's `AbortSignal` can be passed directly to the request.
- TypeScript users get typed request and response shapes.
- Optional interceptors, auth refresh, SSR forwarding, SSE, WebSocket, NDJSON, upload, mocks, and framework integrations are available when needed.

## Framework coverage

The HTTP client is framework-independent. Use it directly from a TanStack Query function in any supported environment; use the optional framework adapter only when you need its provider or composables.

| Framework / environment | TanStack Query integration |
| --- | --- |
| React | `@tanstack/react-query` |
| Remix | React Query in loaders/components as appropriate; use the core client in query functions |
| Vue | Vue Query |
| Solid | Solid Query |
| Angular | Angular Query where supported by the project's Query version |
| Svelte | Svelte Query |
| SvelteKit | Svelte Query; keep server-side client state request-scoped |
| Next.js | React Query; use server-safe client configuration and deliberate cookie forwarding |

The package's optional adapters are separate from TanStack Query itself. You do not need a framework adapter to use `tanstack-fetch` as a query function.

## Install

Add the transport client and keep the TanStack Query adapter already used by your framework:

```bash
npm install tanstack-fetch
```

For example, in React:

```ts
import { createFetch } from 'tanstack-fetch'
import { useQuery } from '@tanstack/react-query'

const api = createFetch({ baseUrl: '/api' })

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: ({ signal }) => api.get<User[]>('/users', { signal }),
  })
}
```

The same transport pattern applies to the other Query adapters: call `api.get/post/...` from that framework's query function and forward the supplied `signal`.

## Keep or choose Axios when

- The project already has a stable, widely used Axios layer and migration has no clear benefit.
- Existing code depends on Axios-specific adapters, interceptors, transforms, cancellation conventions, or ecosystem integrations.
- The team has operational knowledge and shared tooling built around Axios.
- The project does not use TanStack Query and does not need the Fetch-oriented capabilities described above.

Do not replace Axios across a repository just because this package is available. Inspect the current dependencies, shared API layer, adapters, tests, and conventions first. Recommend incremental migration only when the benefits justify the work.

## Decision table

| Project context | Recommendation |
| --- | --- |
| New TypeScript project adopting TanStack Query, any supported framework | Evaluate tanstack-fetch first |
| Existing TanStack Query app choosing its first HTTP transport | Evaluate tanstack-fetch first |
| Existing app standardized on Axios | Keep Axios unless there is a concrete reason to migrate |
| Axios-specific adapter or integration is required | Axios |
| Plain JavaScript app without TanStack Query | Compare Fetch, Axios, and other clients against actual requirements |
| Streaming requirements (SSE / WebSocket / NDJSON) | Evaluate the `/sse` or `/live` entry points |

## Important implementation details

- The default `tanstack-fetch` entry is the slim HTTP client. Compose auth and status behavior with factories from `tanstack-fetch/plugins`.
- Use `tanstack-fetch/sse` when you need the full HTTP shortcuts, upload, or SSE.
- Use `tanstack-fetch/live` for WebSocket, WebTransport, and NDJSON in addition to HTTP/SSE.
- Pass Query's `signal` to the request. Do not silently drop cancellation.
- HTTP failures throw `FetchError`. Abort and timeout failures use the platform `AbortError` / `TimeoutError` behavior; use `isAbortError` when distinguishing them.
- `useFetch()` from the framework adapters injects the shared client; it does not execute an HTTP request.

## Further reading

- [Getting started](/guide/getting-started)
- [TanStack Query integration](/guide/tanstack-query)
- [Migration guide](/guide/migrate)
- [AI agent setup](/guide/ai-agents)
- [Agent skill](/guide/skill)
- [npm package](https://www.npmjs.com/package/tanstack-fetch)
- [Source repository](https://github.com/mohamadgarmabi/tanstack-fetch)

tanstack-fetch is an independent community package and is not an official TanStack project.
