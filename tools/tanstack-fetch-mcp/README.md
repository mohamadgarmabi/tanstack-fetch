# tanstack-fetch MCP server

An MCP server for AI coding agents. It exposes structured tools for discovering the right package entry point, searching the published documentation index, retrieving examples, framework setup, migration guidance, release notes, and heuristic code checks.

## Requirements

- Node.js 18+
- An MCP-compatible client

## Run from this repository

From the repository root:

```bash
cd tools/tanstack-fetch-mcp
npm install
npm run build
node dist/index.js
```

The server uses stdio. Do not add console output to stdout; MCP protocol messages use that stream.

## MCP client configuration

```json
{
  "mcpServers": {
    "tanstack-fetch": {
      "command": "node",
      "args": ["/absolute/path/to/tanstack-fetch/tools/tanstack-fetch-mcp/dist/index.js"]
    }
  }
}
```

## Tools

| Tool | Purpose |
| --- | --- |
| `get_project_overview` | Mental model, capabilities, and critical rules |
| `search_docs` | Search the live `llms.txt` index |
| `get_entry_point` | Select the correct package export |
| `get_usage_example` | Canonical examples for Query, params, errors, SSE, WS, frameworks, mocks |
| `get_framework_guide` | React, Vue, Nuxt, Solid, Svelte, Angular, Next.js |
| `get_migration_guide` | CLI and migration semantics |
| `get_changelog` | Release information from the live index |
| `validate_usage` | Heuristic review for common integration mistakes |

## Design notes

- The server does not execute user code or modify the user's project.
- Documentation search and changelog lookup require network access to the published documentation site.
- Core examples and entry-point guidance are bundled, so those tools work offline.
- `validate_usage` is intentionally heuristic. It is not a TypeScript compiler, linter, security scanner, or substitute for tests.
- The package is currently a repository-local preview. Publish it to npm only after CI, compatibility, and package naming checks.

## Development

```bash
npm run dev
npm run typecheck
npm run build
``
