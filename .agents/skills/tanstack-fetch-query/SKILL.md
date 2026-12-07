---
name: tanstack-fetch-query
description: Implement tanstack-fetch with TanStack Query for queries, mutations, cancellation, typed params, cache updates, and error handling. Use when building server-state features or replacing Axios/fetch in a Query application.
---

# tanstack-fetch + TanStack Query

Use this skill when wiring server state to TanStack Query.

## First principles

- Create one shared client in an application API module.
- tanstack-fetch returns parsed data directly. Never use Axios-style `response.data`.
- HTTP errors throw `FetchError` by default.
- Always forward the Query `AbortSignal`.
- Keep server state in TanStack Query, not a second client-side store.

## Setup

```ts
import { createFetch } from "tanstack-fetch";

export const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
});
```

## Query

```ts
useQuery({
  queryKey: ["users"],
  queryFn: ({ signal }) => api.get<User[]>("/users", { signal }),
});
```

## Typed path params and query params

```ts
api.get<User, { id: string }>("/users/:id", {
  params: { id },
});

api.get<User[]>("/users", {
  query: { page: 1, search: "ada" },
});
```

Prefer typed path params over string concatenation.

## Mutation

```ts
useMutation({
  mutationFn: (body: CreateUser) =>
    api.post<User, NoParams, CreateUser>("/users", { body }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
});
```

Use the application's existing cache invalidation conventions. Do not introduce a new global store for server data.

## Errors

```ts
import { isAbortError, isFetchError } from "tanstack-fetch";

try {
  await api.get("/users");
} catch (error) {
  if (isAbortError(error)) {
    // AbortError (Query cancelled) or TimeoutError (timeoutMs): not an HTTP failure
  } else if (isFetchError(error)) {
    // error.status, error.code, error.body, error.message
  }
  throw error;
}
```

Do not swallow errors. Aborts and timeouts reject with `AbortError` / `TimeoutError`, never `FetchError`: check `isAbortError` first and do not report cancellation as a server error.

Retry only HTTP failures that can succeed later:

```ts
useQuery({
  queryKey: ["users"],
  queryFn: ({ signal }) => api.get<User[]>("/users", { signal }),
  retry: (count, error) =>
    !isAbortError(error) &&
    !(isFetchError(error) && error.status >= 400 && error.status < 500) && // 4xx will not change; network errors are status 0
    count < 3,
});
```

## Checklist

- [ ] Shared client, not one client per component
- [ ] Query signal forwarded
- [ ] Correct response type and path params
- [ ] No Axios-style `data` unwrapping
- [ ] Errors are surfaced or handled intentionally; `isAbortError` checked before `isFetchError`
- [ ] Mutations invalidate/update the right query keys
- [ ] Typecheck and tests pass

## References

- https://mohamadgarmabi.github.io/tanstack-fetch/guide/tanstack-query
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/errors
- Use MCP `get_entry_point` and `get_usage_example` when available.
