export type NavItem = { text: string; link?: string; activeMatch?: string; items?: NavItem[] }
export type SidebarItem = { text: string; link?: string; items?: SidebarItem[]; collapsed?: boolean }

export const SITE_URL = 'https://mohamadgarmabi.github.io/tanstack-fetch'
/** Router / Vite base (GitHub Pages project site). */
export const BASE = '/tanstack-fetch'
export const SITE_NAME = 'tanstack-fetch'
export const AUTHOR_NAME = 'Mohammad Garmabi'
export const AUTHOR_EMAIL = 'mwmdgmb@gmail.com'
export const AUTHOR_URL = `${SITE_URL}/author`
export const GITHUB_URL = 'https://github.com/mohamadgarmabi/tanstack-fetch'
export const LINKEDIN_URL = 'https://www.linkedin.com/in/mohammad-garmabi/'
export const GITHUB_PROFILE_URL = 'https://github.com/mohamadgarmabi'
export const NPM_URL = 'https://www.npmjs.com/package/tanstack-fetch'

export const nav: NavItem[] = [
      { text: 'Documentation', link: '/docs', activeMatch: '^/(docs|guide)/' },
      { text: 'API', link: '/api/create-fetch', activeMatch: '/api/' },
      { text: 'Comparison', link: '/guide/comparison' },
      { text: 'Playground', link: '/examples/playground', activeMatch: '/examples/' },
      { text: 'Blog', link: '/blog/', activeMatch: '/blog/' },
      {
        text: 'More',
        items: [
          { text: 'Recipes', link: '/recipes/refresh-token' },
          { text: 'Examples', link: '/examples/' },
          { text: 'Packages', link: '/packages' },
          { text: 'Agent skill', link: '/guide/skill' },
          { text: 'MCP server', link: '/guide/mcp' },
          { text: 'Author', link: '/author' },
          { text: 'Changelog', link: `${GITHUB_URL}/blob/main/CHANGELOG.md` },
                    { text: 'LLM context', link: `${SITE_URL}/llms.txt` },
          { text: 'npm', link: NPM_URL },
        ],
      },
    ]

export const sidebar: Record<string, SidebarItem[]> = {
      '/docs/': [
        {
          text: 'Documentation',
          items: [
            { text: 'Docs hub', link: '/docs/' },
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Introduction', link: '/guide/introduction' },
            { text: 'TanStack Query', link: '/guide/tanstack-query' },
            { text: 'React', link: '/guide/react' },
            { text: 'Vue & Nuxt', link: '/guide/vue' },
            { text: 'Solid', link: '/guide/solid' },
            { text: 'Angular', link: '/guide/angular' },
            { text: 'Svelte & SvelteKit', link: '/guide/svelte' },
            { text: 'SSR', link: '/guide/ssr' },
            { text: 'API reference', link: '/api/create-fetch' },
            { text: 'Blog', link: '/blog/' },
          ],
        },
      ],
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is tanstack-fetch?', link: '/guide/introduction' },
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Agent skill', link: '/guide/skill' },
            { text: 'MCP server', link: '/guide/mcp' },
            { text: 'AI coding agent setup', link: '/guide/ai-agents' },
            { text: 'Why this API?', link: '/guide/why' },
            { text: 'Comparison', link: '/guide/comparison' },
            { text: 'Choosing an HTTP client', link: '/guide/ai-selection' },
            { text: 'Migrate (axios / ky / ofetch / fetch)', link: '/guide/migrate' },
          ],
        },
        {
          text: 'Core',
          items: [
            { text: 'Configuration', link: '/guide/configuration' },
            { text: 'Errors', link: '/guide/errors' },
            { text: 'TanStack Query', link: '/guide/tanstack-query' },
            { text: 'Plugins & interceptors', link: '/guide/plugins' },
          ],
        },
        {
          text: 'Integrations',
          items: [
            { text: 'React', link: '/guide/react' },
            { text: 'Vue & Nuxt', link: '/guide/vue' },
            { text: 'Solid', link: '/guide/solid' },
            { text: 'Angular', link: '/guide/angular' },
            { text: 'Svelte & SvelteKit', link: '/guide/svelte' },
            { text: 'SSR (Next.js & Nuxt)', link: '/guide/ssr' },
            { text: 'SSE', link: '/guide/sse' },
            { text: 'WebSocket, WebTransport & streams', link: '/guide/websocket' },
            { text: 'Upload', link: '/guide/upload' },
            { text: 'Mocking', link: '/guide/mocking' },
            { text: 'tRPC', link: '/guide/trpc' },
            { text: 'OpenAPI CLI', link: '/guide/openapi' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'API reference',
          items: [
            { text: 'createFetch', link: '/api/create-fetch' },
            { text: 'FetchClient', link: '/api/fetch-client' },
            { text: 'Errors', link: '/api/errors' },
            { text: 'Plugins', link: '/api/plugins' },
            { text: 'tRPC helpers', link: '/api/trpc' },
          ],
        },
        {
          text: 'Framework adapters',
          items: [
            { text: 'React', link: '/api/react' },
            { text: 'Vue', link: '/api/vue' },
          ],
        },
      ],
      '/recipes/': [
        {
          text: 'Recipes',
          items: [
            { text: 'Refresh token', link: '/recipes/refresh-token' },
            { text: 'Rate limit (429)', link: '/recipes/rate-limit' },
            { text: 'tRPC + Router / Start', link: '/recipes/trpc' },
          ],
        },
      ],
      '/blog/': [
        {
          text: 'Blog',
          items: [{ text: 'All posts', link: '/blog/' }],
        },
        {
          text: 'Tutorials',
          collapsed: false,
          items: [
            {
              text: 'TanStack Query error handling with fetch',
              link: '/blog/tanstack-query-error-handling-fetch',
            },
            {
              text: 'TanStack Query retry: why it stops',
              link: '/blog/tanstack-query-retry-not-working-fix',
            },
            {
              text: 'Mock your API: HTTP, SSE & WebSocket',
              link: '/blog/mock-api-http-sse-websocket-tanstack-fetch',
            },
            {
              text: 'TanStack Pacer + Query + tanstack-fetch',
              link: '/blog/tanstack-pacer-tanstack-query-tanstack-fetch',
            },
            {
              text: 'TanStack Query SSE in React',
              link: '/blog/tanstack-query-sse-react-live-updates',
            },
            {
              text: 'TanStack Start 1.0 — 6 real-world patterns',
              link: '/blog/tanstack-start-1-0-tanstack-fetch-6-real-world-patterns',
            },
          ],
        },
        {
          text: 'Framework guides',
          collapsed: false,
          items: [
            { text: 'React · axios vs tanstack-fetch', link: '/blog/react-axios-tanstack-fetch' },
            { text: 'Vue · ofetch vs tanstack-fetch', link: '/blog/vue-ofetch-tanstack-fetch' },
            {
              text: 'Next.js · fetch vs tanstack-fetch',
              link: '/blog/nextjs-fetch-tanstack-fetch',
            },
            { text: 'Nuxt · $fetch vs tanstack-fetch', link: '/blog/nuxt-ofetch-tanstack-fetch' },
            { text: 'Solid · fetch vs tanstack-fetch', link: '/blog/solid-fetch-tanstack-fetch' },
            {
              text: 'TanStack Start / Router',
              link: '/blog/tanstack-start-router-tanstack-fetch',
            },
            {
              text: 'Svelte / SvelteKit · fetch vs tanstack-fetch',
              link: '/blog/sveltekit-fetch-tanstack-fetch',
            },
            {
              text: 'Angular · HttpClient vs tanstack-fetch',
              link: '/blog/angular-http-client-tanstack-fetch',
            },
          ],
        },
        {
          text: 'Releases',
          collapsed: true,
          items: [
            {
              text: '2.2.1 — SSE reconnects · relative baseUrl · SSR safety',
              link: '/blog/tanstack-fetch-2-2-1',
            },
            {
              text: '2.1.0 — abortable retries · safer refresh · array query',
              link: '/blog/tanstack-fetch-2-1-0',
            },
            { text: '2.0.0 — 3.57KB core · typed live params', link: '/blog/tanstack-fetch-2-0-0' },
            {
              text: '1.8.0 — WebSocket · WebTransport · NDJSON',
              link: '/blog/tanstack-fetch-1-8-0',
            },
            { text: '1.7.1 — timeouts · URLs · errors', link: '/blog/tanstack-fetch-1-7-1' },
            { text: '1.7.0 — doctor · Solid · Svelte', link: '/blog/tanstack-fetch-1-7-0' },
            { text: '1.6.3 — migrate CLI', link: '/blog/tanstack-fetch-1-6-3' },
            { text: '1.6.1 — path params', link: '/blog/tanstack-fetch-1-6' },
            { text: '1.5.0 — Vue & Nuxt', link: '/blog/tanstack-fetch-1-5' },
            { text: '1.3 → 1.4.2', link: '/blog/tanstack-fetch-1-4' },
          ],
        },
      ],
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Overview', link: '/examples/' },
            { text: 'Live playground', link: '/examples/playground' },
            { text: 'React Query', link: '/examples/react' },
            { text: 'Next.js SSR', link: '/examples/next-ssr' },
            { text: 'Nuxt SSR', link: '/examples/nuxt-ssr' },
            { text: 'Upload', link: '/examples/upload' },
            { text: 'SSE', link: '/examples/sse' },
            { text: 'WebSocket · WebTransport · NDJSON', link: '/examples/realtime' },
            { text: 'Cookbook — every feature', link: '/examples/cookbook' },
            { text: 'DevTools', link: '/examples/devtools' },
          ],
        },
      ],
    }
