---
title: 'TanStack Router Loaders: query() vs ensureQueryData and fetchQuery'
titleTemplate: false
description: 'Choose the right TanStack Query loader strategy: understand cached data, staleTime, errors, and the newer queryClient.query API with typed tanstack-fetch requests.'
date: 2026-12-05
category: Tutorials
tags: ['TanStack Query', 'TanStack Router', 'TanStack Start', 'TypeScript', 'Data Loading']
---

# TanStack Router loaders: query() vs ensureQueryData and fetchQuery

A route loader and a query cache solve related, but different, problems. The loader knows *when a route is about to render*. TanStack Query knows whether server state is cached, fresh, fetching, or failed.

When those two systems meet, one small method choice can change navigation latency, whether stale data is shown, and whether a failed request reaches the route error boundary.

This guide focuses on the current TanStack Query API and the migration path from `ensureQueryData`, `fetchQuery`, and `prefetchQuery`. The HTTP examples use **[tanstack-fetch](/guide/introduction)**, an independent community project, not an official TanStack package.

## Start with one query definition

Keep the query key and function in one reusable options factory. The route loader and the component must describe the same resource with the same key.

```ts
// src/queries/users.ts
import { queryOptions } from '@tanstack/react-query'
import { api } from '~/lib/api'

export type User = {
  id: string
  name: string
  email: string
}

export const userQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ['users', id],
    queryFn: ({ signal }) =>
      api.get<User, { id: string }>('/users/:id', {
        params: { id },
        signal,
      }),
    staleTime: 30_000,
  })
```

The transport accepts Query's `AbortSignal`, so a request that is no longer needed can be cancelled. The generic supplies a compile-time result type; it does not validate JSON received from the network. Validate untrusted API responses at runtime when the data crosses a trust boundary.

## The important difference: return data or only warm the cache?

Historically, three QueryClient methods were common in loaders:

| Method | Loader behavior | Error behavior | Result |
| --- | --- | --- | --- |
| `ensureQueryData` | Return cached data if present; fetch if absent | Fetch errors reject | `Promise<TData>` |
| `fetchQuery` | Return fresh cached data or fetch when stale | Fetch errors reject | `Promise<TData>` |
| `prefetchQuery` | Fetch ahead of use, subject to freshness | Does not throw query errors to caller | `Promise<void>` |

The distinction between the first two matters. `ensureQueryData` is useful when the route can render an existing cached value even if it is stale. `fetchQuery` is useful when the loader needs data that satisfies its freshness policy before it continues.

These older methods are familiar in many existing codebases, but the current TanStack Query documentation introduces `queryClient.query()` as the unified imperative API and marks the older methods for deprecation/removal in the next major version. Check the version installed in your app before copying older snippets.

## Use queryClient.query() in current Query versions

The unified `queryClient.query()` API is documented for TanStack Query **5.102 and newer**. Earlier v5 releases use the legacy methods described above, so check your installed version before adopting this section. For a route that must have data before rendering, await the query. The query options remain shared with the component.

```tsx
// src/routes/users.$userId.tsx
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { userQueryOptions } from '~/queries/users'

export const Route = createFileRoute('/users/$userId')({
  loader: ({ context, params }) =>
    context.queryClient.query(userQueryOptions(params.userId)),
  component: UserPage,
})

function UserPage() {
  const { userId } = Route.useParams()
  const { data } = useQuery(userQueryOptions(userId))

  return <h1>{data.name}</h1>
}
```

The loader waits for the promise. A request failure rejects the loader, so the route's error handling can show a deliberate failure state instead of rendering a page that assumes required data exists.

The query key is identical in the loader and component. That is what lets the component read the result already stored in the Query cache instead of creating a second, unrelated cache entry.

## Start secondary work without blocking navigation

Not every request is critical to the first render. For example, a user profile may be required, while activity history can appear a moment later.

Start the secondary query but do not await it:

```tsx
import { noop } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { activityQueryOptions, userQueryOptions } from '~/queries/users'

export const Route = createFileRoute('/users/$userId')({
  loader: ({ context, params }) => {
    void context.queryClient.query(activityQueryOptions(params.userId)).catch(noop)

    return context.queryClient.query(userQueryOptions(params.userId))
  },
})
```

This starts both requests as early as the loader runs, while the returned promise only blocks on the critical user record. The component can subscribe to activity with `useQuery` and render its pending or error state independently.

Do not swallow errors for data the route cannot function without. Use a non-blocking prefetch only when the UI has a reasonable fallback if that request fails.

## Parallelize independent route data

If two resources are both required, start both before awaiting either. Sequential awaits create a network waterfall. The example assumes `permissionsQueryOptions` is a typed options factory defined alongside `userQueryOptions`, with a distinct permissions query key.

```ts
loader: async ({ context, params }) => {
  const user = context.queryClient.query(userQueryOptions(params.userId))
  const permissions = context.queryClient.query(
    permissionsQueryOptions(params.userId),
  )

  const [userData, permissionData] = await Promise.all([user, permissions])

  return { user: userData, permissions: permissionData }
}
```

This is parallel HTTP work, not one batched HTTP request. TanStack Query manages each resource under its own query key. If the backend supports a true bulk endpoint, define one query for that endpoint and send one request through the transport.

For more on the difference between request timing, caching, and actual API batching, see [TanStack Query batching with Pacer](/blog/tanstack-pacer-tanstack-query-tanstack-fetch).

## TanStack Start and SSR: keep the QueryClient request-scoped

On the server, do not share a user-specific QueryClient or authenticated fetch client across requests. A process-wide singleton can leak cached user data or credentials between visitors.

Create the QueryClient in the appropriate router/request context, and ensure the server-side transport receives credentials from the incoming request. The [tanstack-fetch SSR guide](/guide/ssr) covers forwarding request headers and cookies; the [TanStack Start guide](/blog/tanstack-start-router-tanstack-fetch) shows the router-context integration.

For a current TanStack Start + Query setup, follow the versioned [TanStack Start Query integration guide](https://tanstack.com/start/latest/docs/framework/react/guide/tanstack-query). Router and Query integration APIs evolve, so do not assume a snippet written for an older Query minor is still the recommended pattern.

## A practical decision rule

- **Critical route data:** await `queryClient.query(options)` and let the route's error handling handle failure.
- **Non-critical data:** start `queryClient.query(options)` without awaiting it, and attach `.catch(noop)` if the component will handle its own error state.
- **Existing code on older Query versions:** understand the stale-data difference between `ensureQueryData` and `fetchQuery`; migrate against the exact Query version you have installed.
- **Independent requests:** start them together and await with `Promise.all`.
- **Actual batching:** requires an API endpoint that accepts multiple resources. Query's cache and parallel loaders do not combine unrelated requests into one HTTP payload.

The same query options can be consumed by `useQuery`, a router loader, or a prefetch path. That consistency is more important than choosing a fashionable method name: it keeps cache identity, request cancellation, freshness, and error behavior aligned.

## Related reading

- [TanStack Query integration](/guide/tanstack-query): shared query options and framework examples
- [TanStack Start + tanstack-fetch](/blog/tanstack-start-router-tanstack-fetch): router context and server-side data loading
- [TanStack Query batching with Pacer](/blog/tanstack-pacer-tanstack-query-tanstack-fetch): debounce, queue, and real API batching
- [SSR and request forwarding](/guide/ssr): safe server-side credentials and cookies
- [TanStack Query retry troubleshooting](/blog/tanstack-query-retry-not-working-fix): retry behavior and failure diagnosis
