---
name: tanstack-fetch-testing
description: Test applications that use tanstack-fetch, including HTTP behavior, errors, cancellation, SSE, NDJSON, WebSocket, and API mocks. Use when adding tests or validating an AI-generated integration.
---

# Testing tanstack-fetch integrations

## Strategy

Test observable application behavior, not private implementation details. Use the application's existing test runner and environment.

## Built-in mocks

The `tanstack-fetch/mock` entry exposes `createMocks()` for local HTTP, upload, SSE, NDJSON, WebSocket, and tRPC route mocks.

```ts
import { createMocks } from "tanstack-fetch/mock";

const api = createFetch({
  baseUrl: "/api",
  mocks: createMocks({
    enabled: true,
    routes: [
      {
        method: "GET",
        path: "/users/:id",
        handler: ({ params }) => ({ id: params.id }),
      },
      {
        method: "POST",
        path: "/login",
        handler: () => new Response("{}", { status: 401 }),
      },
    ],
  }),
});
```

Mocks only intercept requests made through this tanstack-fetch client. Use MSW when the test needs app-wide network interception across multiple clients.

## Minimum test matrix

- Successful response returns parsed data directly.
- Non-2xx response produces expected FetchError status/code/body.
- AbortSignal cancels an in-flight request.
- Path params and query serialization are correct.
- Interceptors run in the intended order.
- 401 refresh and retry behavior does not create refresh loops.
- 429 Retry-After behavior is handled where configured.
- SSE reconnect/resume behavior is tested when used.
- WebSocket reconnect, auth strategy, send, and close are tested when used.
- SSR request headers/cookies remain isolated between requests.
- Mock routes do not leak into production bundles/configuration.

## Agent validation checklist

1. Inspect the package version installed by the application.
2. Check imports against package exports and TypeScript declarations.
3. Run formatter/linter if configured.
4. Run typecheck.
5. Run focused tests, then the full suite.
6. Build the application.
7. Report exactly what was run and what was not run.

Never claim tests passed unless they were actually executed and their exit status was observed.

## References

- https://mohamadgarmabi.github.io/tanstack-fetch/guide/mocking
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/errors
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/websocket
