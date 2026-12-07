import { createFetch } from 'tanstack-fetch/sse'

export type Tick = { n: number; at: string }

const encoder = new TextEncoder()

/** Mock event-stream response: `limit` ticks, one every `everyMs`. */
export const createTickFetch = (limit: number, everyMs: number): typeof fetch => {
  return async () => {
    let n = 0
    let timer: ReturnType<typeof setInterval> | null = null
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controller.enqueue(encoder.encode(': connected\n\n'))
        timer = setInterval(() => {
          n += 1
          controller.enqueue(encoder.encode(`id: ${n}\nevent: tick\ndata: ${JSON.stringify({ n, at: new Date().toISOString() })}\n\n`))
          if (n >= limit) {
            if (timer) clearInterval(timer)
            timer = null
            controller.close()
          }
        }, everyMs)
      },
      cancel: () => {
        if (timer) clearInterval(timer)
        timer = null
      },
    })
    return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } })
  }
}

export const createTickApi = (limit: number, everyMs: number) =>
  createFetch({
    baseUrl: 'https://demo.tanstack-fetch.local',
    fetch: createTickFetch(limit, everyMs),
    plugins: ['sse-resume'],
    getToken: () => 'demo-token',
  })
