# tanstack-fetch for AI agents

This repository provides two complementary integrations:

- **Agent Skills**: reusable instructions that teach coding agents how to implement this library correctly.
- **MCP server**: live, structured tools for discovering documentation, entry points, examples, migration guidance, and common mistakes.

They are independent. Install the skill for portable guidance; connect the MCP server when the agent needs on-demand reference lookup. Use both for the best experience.

## Current package

- Package: `tanstack-fetch`
- Current repository package version: see root `package.json` (do not assume this file's version is current).
- Documentation: https://mohamadgarmabi.github.io/tanstack-fetch/
- LLM index: https://mohamadgarmabi.github.io/tanstack-fetch/llms.txt
- Repository: https://github.com/mohamadgarmabi/tanstack-fetch
- Independent project; not an official TanStack package.

## Install an Agent Skill

From the application repository:

```bash
npx skills add mohamadgarmabi/tanstack-fetch --skill tanstack-fetch
```

Other focused skills are available in `.agents/skills/` and can be installed by name:

- `tanstack-fetch-query`
- `tanstack-fetch-realtime`
- `tanstack-fetch-migration`
- `tanstack-fetch-testing`

## Connect the MCP server

The server package lives in `tools/tanstack-fetch-mcp`. Until it is published to npm, run it from a local checkout:

```bash
git clone https://github.com/mohamadgarmabi/tanstack-fetch.git
cd tanstack-fetch/tools/tanstack-fetch-mcp
npm install
npm run build
```

Then configure your MCP client to launch the built server. Example:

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

Use an absolute path. The server communicates over stdio and writes protocol messages to stdout; diagnostics go to stderr.

## MCP capabilities

- `get_project_overview`: core mental model and supported capabilities.
- `search_docs`: search the published LLM documentation index.
- `get_entry_point`: choose the correct package export for a feature.
- `get_usage_example`: retrieve canonical implementation patterns.
- `get_framework_guide`: framework-specific integration guidance.
- `get_migration_guide`: migrate from Axios, ky, ofetch, or native fetch.
- `get_changelog`: retrieve current release notes from the docs index.
- `validate_usage`: heuristic review for common integration mistakes.

The MCP server is a documentation assistant, not a TypeScript compiler. Always run the host application's typecheck and tests before considering generated code complete.

## Important implementation rules

1. Return response data directly. Do not wrap it in Axios-style `{ data }`.
2. HTTP failures throw `FetchError` by default.
3. Pass TanStack Query's `signal` to the request.
4. Reuse a shared client rather than constructing one per component/request.
5. Use `tanstack-fetch/sse` for SSE and upload; use `tanstack-fetch/live` for WebSocket, WebTransport, and NDJSON.
6. On the slim `tanstack-fetch` entry, use interceptor factories from `tanstack-fetch/plugins`; do not assume the full-client shortcuts exist.
7. In browsers, WebSocket authentication requires an explicit `authIn` strategy when a token is used.
8. In Nuxt, alias the package's Vue `useFetch` to avoid colliding with Nuxt's built-in `useFetch`.

## Source of truth

The published package's types and the repository source are authoritative for API behavior. The live `llms.txt` index is the MCP server's documentation search source. If an example conflicts with installed package types, trust the installed types and report the discrepancy.
