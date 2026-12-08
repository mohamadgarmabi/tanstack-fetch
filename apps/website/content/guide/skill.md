---
title: 'Agent skill for Cursor and Claude Code'
description: Install the tanstack-fetch Cursor / Agent Skills package so coding agents follow the correct createFetch patterns.
---

# Agent skill

![Agent skill](/images/page-guide-skill.jpg)

Teach Cursor, Claude Code, Codex, and other Agent Skills–compatible tools how to use **tanstack-fetch v2** correctly (shared client, Query `signal`, typed path params, slim core + interceptors, SSE, WebSocket / NDJSON, SSR, React, Vue/Nuxt, DevTools).

## Install (one command)

Pick your runner — same skill either way:

<InstallTabs kind="skills" />

Global (all projects on this machine):

<InstallTabs kind="skills" global />

From this docs site (direct skill URL):

<InstallTabs
  kind="skills"
  skill="https://mohamadgarmabi.github.io/tanstack-fetch/skills/tanstack-fetch"
/>

## What you get

Skill folder: [`.agents/skills/tanstack-fetch`](https://github.com/mohamadgarmabi/tanstack-fetch/tree/main/.agents/skills/tanstack-fetch)

- `SKILL.md` — v2.1.0: install, entry points + gzip sizes, shared client, interceptors, Query, errors, React, **Vue/Nuxt**, SSE, WebSocket / WebTransport / NDJSON, SSR, upload, DevTools, tRPC
- `references/` — entry sizes + status-handler map

After install, invoke with `/tanstack-fetch` or let the agent pick it up when you work on HTTP / Query / SSE / Vue.

## Manual install

```bash
mkdir -p .agents/skills
curl -fsSL https://codeload.github.com/mohamadgarmabi/tanstack-fetch/tar.gz/main \
  | tar -xz --strip-components=3 -C .agents/skills \
    '*/.agents/skills/tanstack-fetch'
```

Or copy from the repo:

```bash
cp -R path/to/tanstack-fetch/.agents/skills/tanstack-fetch .agents/skills/
```

Cursor also discovers `.cursor/skills/`, `~/.agents/skills/`, and `~/.cursor/skills/`.

## Verify

::: code-group

```bash [npm]
npx skills list
```

```bash [pnpm]
pnpm dlx skills list
```

```bash [yarn]
yarn dlx skills list
```

```bash [bun]
bunx skills list
```

:::

You should see `tanstack-fetch`. Open **Customize → Skills** in Cursor to confirm.

## Related

- [Getting started](/guide/getting-started)
- [Vue & Nuxt](/guide/vue)
- <a href="https://mohamadgarmabi.github.io/tanstack-fetch/skills/tanstack-fetch/SKILL.md" target="_blank">Raw skill file</a>
- [LLM context (`llms.txt`)](https://mohamadgarmabi.github.io/tanstack-fetch/llms.txt)
- [Release 2.3.0 — one SSE connection for every tab](/blog/share-sse-connection-across-tabs)
- [Release 2.2.1 — bug fixes · SSE reconnects · SSR safety](/blog/tanstack-fetch-2-2-1)
- [Release 2.1.0 — abortable retries · safer refresh · array query](/blog/tanstack-fetch-2-1-0)
- [Release 2.0.0 — 3.57KB core · typed live params](/blog/tanstack-fetch-2-0-0)
- [Release 1.8.0 — WebSocket · WebTransport · NDJSON](/blog/tanstack-fetch-1-8-0)
- [Release 1.7.1 — timeouts · URLs · errors](/blog/tanstack-fetch-1-7-1)
- [Release 1.7.0 — doctor · Solid · Svelte](/blog/tanstack-fetch-1-7-0)
- [Release 1.6.3 — migrate](/blog/tanstack-fetch-1-6-3)
- [Release 1.6.1](/blog/tanstack-fetch-1-6)
- [Agent Skills spec](https://agentskills.io/)
- [`npx skills` CLI](https://github.com/vercel-labs/skills)
