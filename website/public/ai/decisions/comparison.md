# Comparison: tanstack-fetch, native fetch, Axios

| Need | tanstack-fetch | Native fetch | Axios |
| --- | --- | --- | --- |
| Return value | Parsed data | `Response` (manual parse) | `{ data }` envelope |
| HTTP errors | Throws typed `FetchError` | Does not throw on 4xx/5xx | Throws `AxiosError` |
| AbortSignal | Pass Query's `signal` | Supported | Supported |
| Interceptors / auth refresh | Built in (`/plugins`) | Manual | Built in |
| SSE / WebSocket / NDJSON | `/sse`, `/live` | Manual | Not built in |
| TanStack Query fit | Designed for `queryFn` | Needs wrapper code | Needs unwrapping `.data` |
| Ecosystem / adapters | Newer, smaller | None needed | Large, mature |
| Best for | TanStack Query apps | One-off requests | Existing Axios codebases |

Choose by the project's actual constraints. Details: `/guide/comparison` and `/guide/ai-selection` on the docs site.
