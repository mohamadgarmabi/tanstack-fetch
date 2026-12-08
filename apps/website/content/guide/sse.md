---
title: 'SSE with TanStack Query and auth headers'
description: 'Server-Sent Events over fetch with an Authorization header, Last-Event-ID resume and reconnects. api.sse plus useSse for React, Vue, Solid, Angular and Svelte.'
---

# SSE

![Server-Sent Events over fetch with Authorization](/images/docs-sse.png)

`tanstack-fetch/sse` is **framework-agnostic**. Optional `useSse` helpers live in `tanstack-fetch/react`, `/vue`, `/solid`, `/angular`, and `/svelte`.

Need two-way messages or NDJSON? See [WebSocket, WebTransport & streams](/guide/websocket) (`tanstack-fetch/live`, which also includes `api.sse`).

`EventSource` cannot set `Authorization`. Use `tanstack-fetch/sse` (`api.sse`) for authenticated streams — see [`/recipes/eventsource-auth-headers`](/recipes/eventsource-auth-headers).

Use the **Framework** picker in the header to show one stack at a time.

:::: framework core

## Core — `api.sse`

::: tip Framework
**Core** (framework-agnostic) · `tanstack-fetch/sse`
:::

### Live demo

<SseDemo />

```ts
import { createFetch } from 'tanstack-fetch/sse'

const api = createFetch({
  baseUrl: 'https://api.example.com',
  plugins: ['sse-resume'],
  getToken: () => localStorage.getItem('access_token'),
})
```

### Simple handlers

```ts
const stream = api.sse<OrderEvent>('/orders/stream', {
  onMessage: (data) => console.log(data),
})

stream.close()
```

### Async iteration

```ts
for await (const event of api.sse<OrderEvent>('/orders/stream', { signal })) {
  console.log(event.data)
}
```

### Reconnects

With `plugins: ['sse-resume']`, a dropped stream, a network error or a 5xx at open reconnects after 1s and sends `Last-Event-ID` from the last event the server tagged with `id:`. A 4xx (auth, not found) fails without retrying. The retry budget is `maxRetries` (default 2) and resets every time an event arrives, so a long-lived stream can survive many drops. Without the plugin, return `{ action: 'retry', delayMs }` from your own `onSseError` interceptor.

### Share one connection across tabs

New in 2.3.0. Ten open tabs normally mean ten SSE connections receiving the same events. Add `sse-shared` and each stream gets one connection for the whole browser:

```ts
const api = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  getToken: () => localStorage.getItem('access_token'),
  plugins: ['sse-resume', 'sse-shared'],
})

// unchanged: every tab and every component on '/orders/stream' shares one connection
useSse('/orders/stream', { client: api })
```

How it works:

- One tab holds a [Web Lock](https://developer.mozilla.org/docs/Web/API/Web_Locks_API) for the stream and opens the real connection. The other tabs get its `open`, events, error and close over a `BroadcastChannel`.
- When that tab closes or its last subscriber leaves, the browser hands the lock to the next tab, which reconnects with `Last-Event-ID` from the last event. With `sse-resume`, no event is lost.
- Handover resumes only when the server sends `id:` lines. A GET stream without ids is simply opened again. A stream with a body (for example a POST chat answer) without ids is not sent again, because the server would start over and the tabs would show the answer twice: every tab gets `onError` with `error.name === 'SseLeaderLostError'` (since 2.3.1). Show a "Connection interrupted. Retry?" message for it.
- No worker file: nothing to copy into `public/`, no bundler setup, and it works on Chrome for Android, which has no `SharedWorker`. The connection runs in a normal tab, so `getToken`, refresh token, interceptors, mocks and DevTools work as usual.
- Subscribers in the same tab share it too: two components on one stream open one connection.
- A 4xx or a server close ends the stream for every tab, like a normal connection. No tab reconnects.

Details:

- Streams are shared when `path`, `params`, `query`, `headers` and `body` match. Different values get their own connection.
- Only the handler form is shared: `api.sse(path, { onMessage })`, `useSse` and the framework hooks. `for await` iteration, an explicit `lastEventId`, HTTP calls, tRPC, `api.ws` and `api.stream` are never shared.
- Without Web Locks or `BroadcastChannel` (SSR, very old browsers) it falls back to a normal connection.
- The sharing code (1.25KB gzip) loads on first use. Clients without the plugin ship none of it.

Walkthrough: [Share one SSE connection across browser tabs](/blog/share-sse-connection-across-tabs).

### POST with a body

```ts
// LLM-style streaming: a body switches the request to POST and sends JSON
const stream = api.sse<Token>('/chat', { body: { prompt }, onMessage: append })
```

The method is `GET` by default and `POST` when `body` is set; an `onRequest` interceptor can change it.

::::

:::: framework tanstack-start

## TanStack Start

::: tip Framework
**TanStack Start** · `tanstack-fetch/react` · browser-only stream
:::

SSE is a **client** concern. Open the stream in a route component (or a child that only mounts in the browser). Prefer router context for the shared `api` / Query client; keep `useSse` in the component.

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({ plugins: ['sse-resume'] })

export const Route = createFileRoute('/orders/live')({
  component: OrdersLive,
})

const OrdersLive = () => {
  const { data, status, close } = useSse<OrderEvent>('/orders/stream', { client: api })
  return (
    <div>
      <p>{status}</p>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

::::

:::: framework remix

## Remix

::: tip Framework
**Remix** · Client Component / browser-only
:::

Do not open SSE inside a loader. Use a client module (or `ClientOnly`) with `useSse` from `tanstack-fetch/react` — same as React.

```tsx
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({ plugins: ['sse-resume'] })

export const OrdersLive = () => {
  const { data, status, close } = useSse<OrderEvent>('/orders/stream', { client: api })
  return (
    <div>
      <p>{status}</p>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

::::

:::: framework solid-start

## SolidStart

::: tip Framework
**SolidStart** · `tanstack-fetch/solid` · browser-only
:::

```tsx
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/solid'

const api = createFetch({ plugins: ['sse-resume'] })

const OrdersLive = () => {
  const { data, status, close } = useSse<OrderEvent>('/orders/stream', { client: api })
  return (
    <div>
      <p>{status()}</p>
      <pre>{JSON.stringify(data(), null, 2)}</pre>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

Keep the stream out of server entry / SSR load functions.

::::

:::: framework react

## React `useSse`

::: tip Framework
**React** · `tanstack-fetch/react` · Next.js Client Components
:::

### Live demo

<UseSseDemo />

```tsx
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({ plugins: ['sse-resume'] })

const LiveFeed = () => {
  const { data, status, error, close } = useSse<OrderEvent>('/orders/stream', {
    client: api,
  })

  if (status === 'error') return <p>{error?.message}</p>

  return (
    <div>
      <p>{status}</p>
      <p>{data?.id}</p>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

Example: [`examples/sse-live`](https://github.com/mohamadgarmabi/tanstack-fetch/tree/main/examples/sse-live) · [React guide](/guide/react#usesse)

::::

:::: framework vue

## Vue / Nuxt `useSse`

::: tip Framework
**Vue 3 / Nuxt** · `tanstack-fetch/vue`
:::

```vue
<script setup lang="ts">
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/vue'

const api = createFetch({ plugins: ['sse-resume'] })

const { data, status, error, close } = useSse<OrderEvent>('/orders/stream', {
  client: api,
})
</script>

<template>
  <p v-if="status === 'error'">{{ error?.message }}</p>
  <div v-else>
    <p>{{ status }}</p>
    <p>{{ data?.id }}</p>
    <button type="button" @click="close">Stop</button>
  </div>
</template>
```

Guide: [Vue & Nuxt](/guide/vue#usesse)

::::

:::: framework nextjs

## Next.js

::: tip Framework
**React** · Next.js App Router
:::

Use `useSse` in a **Client Component** (`'use client'`).

```tsx
'use client'

import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/react'

const api = createFetch({
  baseUrl: process.env.NEXT_PUBLIC_API_URL,
  plugins: ['sse-resume'],
})

export const OrdersLive = () => {
  const { data, status, close } = useSse<OrderEvent>('/orders/stream', { client: api })
  return (
    <div>
      <p>{status}</p>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

::::

:::: framework solid

## Solid

::: tip Framework
**Solid** · `tanstack-fetch/solid`
:::

```tsx
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/solid'

const api = createFetch({ plugins: ['sse-resume'] })

const OrdersLive = () => {
  const { data, status, error, close } = useSse<OrderEvent>('/orders/stream', {
    client: api,
  })

  if (status() === 'error') return <p>{error()?.message}</p>

  return (
    <div>
      <p>{status()}</p>
      <pre>{JSON.stringify(data(), null, 2)}</pre>
      <button type="button" onClick={close}>
        Stop
      </button>
    </div>
  )
}
```

Guide: [Solid](/guide/solid#usesse)

::::

:::: framework angular

## Angular

::: tip Framework
**Angular** · `tanstack-fetch/angular`
:::

```ts
import { Component } from '@angular/core'
import { createFetch } from 'tanstack-fetch/sse'
import { useSse } from 'tanstack-fetch/angular'

const api = createFetch({ plugins: ['sse-resume'] })

@Component({
  selector: 'app-orders-live',
  template: `
    <p>{{ status() }}</p>
    <pre>{{ data() | json }}</pre>
    <button type="button" (click)="close()">Stop</button>
  `,
})
export class OrdersLiveComponent {
  private readonly stream = useSse<OrderEvent>('/orders/stream', { client: api })
  readonly data = this.stream.data
  readonly status = this.stream.status
  readonly close = this.stream.close
}
```

Guide: [Angular](/guide/angular#usesse)

::::

:::: framework svelte

## Svelte / SvelteKit

::: tip Framework
**Svelte / SvelteKit** · `tanstack-fetch/svelte`
:::

```svelte
<script lang="ts">
  import { createFetch } from 'tanstack-fetch/sse'
  import { useSse } from 'tanstack-fetch/svelte'

  const api = createFetch({ plugins: ['sse-resume'] })
  const { data, status, error, close } = useSse<OrderEvent>('/orders/stream', {
    client: api,
  })
</script>

{#if $status === 'error'}
  <p>{$error?.message}</p>
{:else}
  <p>{$status}</p>
  <pre>{JSON.stringify($data, null, 2)}</pre>
  <button type="button" on:click={close}>Stop</button>
{/if}
```

Keep streams in browser components. Guide: [Svelte](/guide/svelte#usesse)

::::

## Why not EventSource for auth

`EventSource` cannot set custom headers (`Authorization`). Use `tanstack-fetch/sse` (`api.sse`) instead. See [`/recipes/eventsource-auth-headers`](/recipes/eventsource-auth-headers) (problem tutorial) and [`/guide/plugins`](/guide/plugins) (`sse-resume`).

## Cache updates with Query

Inside `onMessage`, update Query state directly so the stream feeds your UI without a second fetch:

```ts
const stream = api.sse<OrderEvent>('/orders/stream', {
  onMessage: (data) => queryClient.setQueryData(['orders'], (prev) => ...),
})
```

Link to [`/guide/tanstack-query`](/guide/tanstack-query) for full `useQuery` / `useMutation` wiring.

## Related

- [TanStack Query SSE in React](/blog/tanstack-query-sse-react-live-updates): initial snapshots, cache updates, authentication and reconnect recovery
- [Share one SSE connection across browser tabs](/blog/share-sse-connection-across-tabs): the `sse-shared` plugin, step by step

- [Examples · SSE](/examples/sse)
- [React](/guide/react#usesse) · [Vue](/guide/vue#usesse) · [Solid](/guide/solid) · [Angular](/guide/angular) · [Svelte](/guide/svelte)
- [Plugins · `sse-resume`](/guide/plugins)
