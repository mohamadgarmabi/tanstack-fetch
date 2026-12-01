---
name: tanstack-fetch-migration
description: Migrate application HTTP calls from Axios, ky, ofetch, or native fetch to tanstack-fetch. Use when replacing HTTP clients, running the migrate CLI, or reviewing migration diffs.
---

# Migrate to tanstack-fetch

## Before changing code

1. Identify the current HTTP client and its wrappers/interceptors.
2. Identify shared auth, refresh, error, retry, timeout, and base URL behavior.
3. Identify server-side call sites and cookie/header forwarding requirements.
4. Identify framework and TanStack Query usage.
5. Confirm installed tanstack-fetch version and inspect its exported types.

## CLI

```bash
npx tanstack-fetch migrate --from axios
```

Supported sources: `axios`, `ky`, `ofetch`, `fetch`, `all`.

Framework hint:

```bash
npx tanstack-fetch migrate --from axios --framework react
```

Review output before using `--write`. For React provider choice, use `--provider` or `--no-provider`.

## Semantic differences

| Previous pattern | tanstack-fetch |
|---|---|
| Axios `response.data` | Direct parsed response value |
| Axios error response | `FetchError` with status/code/body |
| Query function ignores signal | Forward `({ signal })` |
| Per-component client creation | Shared `createFetch` client |
| String-concatenated path params | Typed `params` option |
| Global interceptor side effects | Explicit interceptor composition |

## Entry point choice

- Basic HTTP: `tanstack-fetch`
- Interceptors on core: `tanstack-fetch/plugins`
- SSE and upload: `tanstack-fetch/sse`
- WebSocket/WebTransport/NDJSON: `tanstack-fetch/live`

Do not assume the slim core supports option shortcuts such as `getToken`, `onUnauthorized`, `plugins: []`, or `upload()`.

## Migration validation

- Compare behavior for 401/403/404/429/5xx.
- Verify refresh-token single-flight behavior and retry rules.
- Verify timeout and abort semantics.
- Verify FormData and file upload content-type behavior.
- Verify SSR cookies/headers are request-scoped and not leaked across users.
- Verify query keys, invalidation, and cancellation.
- Run typecheck, unit tests, integration tests, and build.

## References

- https://mohamadgarmabi.github.io/tanstack-fetch/guide/migrate
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/errors
- https://mohamadgarmabi.github.io/tanstack-fetch/guide/ssr
