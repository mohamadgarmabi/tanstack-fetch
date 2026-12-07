---
title: 'MCP server for AI coding agents'
description: Install the tanstack-fetch MCP server so AI coding agents (Cursor, Claude Code, Codex) can search the docs, pick the right entry point, and validate usage.
---

# MCP server

**tanstack-fetch-mcp** is a [Model Context Protocol](https://modelcontextprotocol.io) server for AI coding agents. It exposes structured tools that give coding agents — Cursor, Claude Code, Codex, and other MCP-compatible clients — curated access to **tanstack-fetch** documentation, examples, release notes, and heuristic usage checks.

The server runs over **stdio** and never executes user code.

## Install

```bash
npx -y tanstack-fetch-mcp
```

Requirements: Node.js 18+. Node.js 24 is used by the release workflow.

## MCP client configuration

For stdio MCP-compatible clients, add:

```json
{
  "mcpServers": {
    "tanstack-fetch": {
      "command": "npx",
      "args": ["-y", "tanstack-fetch-mcp"]
    }
  }
}
```

Keep stdout reserved for MCP protocol messages.

## Tools

| Tool                   | Purpose                                                                         |
| ---------------------- | ------------------------------------------------------------------------------- |
| `get_project_overview` | Mental model, capabilities, and critical rules                                  |
| `search_docs`          | Search the live documentation index                                             |
| `get_entry_point`      | Select the correct package export                                               |
| `get_usage_example`    | Canonical examples for Query, params, errors, SSE, WebSocket, frameworks, mocks |
| `get_framework_guide`  | React, Vue/Nuxt, Solid, Svelte, Angular, Next.js                                |
| `get_migration_guide`  | CLI and migration semantics                                                     |
| `get_changelog`        | Release information from the live index                                         |
| `validate_usage`       | Heuristic review for common integration mistakes                                |

## Design notes

- The server does not execute user code or modify the user's project.
- Documentation search and changelog lookup require network access to the published documentation site.
- Core examples and entry-point guidance are bundled, so those tools work offline.
- `validate_usage` is heuristic. It is not a TypeScript compiler, linter, security scanner, or substitute for tests.

## Related

- [Agent skill](/guide/skill) — Cursor / Claude Code / Codex Agent Skills (`npx skills add …`)
- [Getting started](/guide/getting-started) — install and make the first request
- [npm](https://www.npmjs.com/package/tanstack-fetch-mcp) — `tanstack-fetch-mcp`
- [LLM context (`llms.txt`)](https://mohamadgarmabi.github.io/tanstack-fetch/llms.txt)
- [GitHub](https://github.com/mohamadgarmabi/tanstack-fetch/tree/main/packages/mcp)
