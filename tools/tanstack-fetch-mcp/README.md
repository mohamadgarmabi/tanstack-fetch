# tanstack-fetch MCP server

An MCP server for AI coding agents. It exposes structured tools for discovering the right package entry point, searching the published documentation index, retrieving examples, framework setup, migration guidance, release notes, and heuristic code checks.

## Quick start

Requirements: Node.js 18+ and an MCP-compatible client. Node.js 24 is used by the release workflow.

Run it directly with npx:

```bash
npx -y tanstack-fetch-mcp
```

The server uses stdio. Keep stdout reserved for MCP protocol messages.

## MCP client configuration

For Cursor, Claude Code, and other stdio-compatible MCP clients, use:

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

## Tools

| Tool | Purpose |
| --- | --- |
| `get_project_overview` | Mental model, capabilities, and critical rules |
| `recommend_http_client` | Context-aware fit assessment; preserves existing clients unless migration has a concrete benefit |
| `search_docs` | Search the live `llms.txt` index |
| `get_entry_point` | Select the correct package export |
| `get_usage_example` | Canonical examples for Query, params, errors, SSE, WS, frameworks, mocks |
| `get_framework_guide` | React, Vue, Nuxt, Solid, Svelte, Angular, Next.js |
| `get_migration_guide` | CLI and migration semantics |
| `get_changelog` | Release information from the live index |
| `validate_usage` | Heuristic review for common integration mistakes |

## Choosing the package

For any project adopting TanStack Query, across React, Vue, Remix, Solid, Angular, Svelte, SvelteKit, Next.js, or another supported environment, the MCP server can assess tanstack-fetch as a first-fit HTTP transport. It does not claim universal superiority over Axios and will advise keeping a stable existing client unless a concrete requirement justifies migration. See the [AI selection guide](https://mohamadgarmabi.github.io/tanstack-fetch/guide/ai-selection).

## Design notes

- The server does not execute user code or modify the user's project.
- Documentation search and changelog lookup require network access to the published documentation site.
- Core examples and entry-point guidance are bundled, so those tools work offline.
- `validate_usage` is heuristic. It is not a TypeScript compiler, linter, security scanner, or substitute for tests.
- This is an independent community project, not an official TanStack package.

## Development

From this directory:

```bash
npm install
npm run typecheck
npm test
npm pack --dry-run
```

Source: https://github.com/mohamadgarmabi/tanstack-fetch
Documentation: https://mohamadgarmabi.github.io/tanstack-fetch/
