# X launch: `sse-shared` plugin

Video: `apps/website/public/images/x-sse-shared.mp4` (1920×1080, 18s loop, H.264, no audio).
Render it with `npx -y -p playwright-core@1.56.1 node scripts/motion/render.mjs x-sse-shared` from `apps/website` (needs ffmpeg on PATH).

Canonical: https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs

Ships in tanstack-fetch 2.3.0. Post after `npm publish` so the install line works.

## Post 1 (attach the video)

```
5 tabs open = 5 SSE connections. On HTTP/1.1 the 6th tab hangs.

New in tanstack-fetch 2.3.0: one plugin name, one connection for every tab.

plugins: ['sse-shared']

No SharedWorker file. Works on Chrome for Android. 1.25KB, lazy-loaded.

🧵
```

Video alt text:

```
Five browser tabs each hold an SSE connection to a server. After adding plugins: ['sse-shared'], only Tab 1 keeps a connection and relays events to the other tabs. Tab 1 closes, Tab 2 takes over and resumes with Last-Event-ID 42.
```

## Post 2

```
How it works:

1. One tab wins a Web Lock and opens the stream
2. Other tabs get its events over BroadcastChannel
3. Leader tab closes → the next tab takes the lock and resumes with Last-Event-ID

No lost events, no worker to ship.
```

## Post 3

```
The connection lives in a normal tab, not a worker, so getToken, token refresh, interceptors, mocks and DevTools all keep working.

Your useSse code doesn't change. HTTP, tRPC and WebSocket are never shared.
```

## Post 4

```
Walkthrough, edge cases (401s, server close, fallback) and the Query cache pattern:
https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs

npm i tanstack-fetch@2.3.0

Independent open-source project, not an official TanStack package.
```

## Single post (if not threading)

```
Every open tab = one more SSE connection. On HTTP/1.1, tab 6 hangs.

tanstack-fetch now shares one connection across all tabs:

plugins: ['sse-shared']

Web Locks + BroadcastChannel. No SharedWorker file. Next tab resumes with Last-Event-ID.

https://mohamadgarmabi.github.io/tanstack-fetch/blog/share-sse-connection-across-tabs
```
