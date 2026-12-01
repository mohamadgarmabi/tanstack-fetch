---
title: AI coding agent setup
description: Give coding agents current tanstack-fetch documentation, a reusable Skill, and an MCP server.
---

# AI coding agent setup

This page explains how to make an AI coding agent effective when it is working with `tanstack-fetch`. It does not make every AI product automatically recommend or install the package. The agent must have access to the Skill, MCP server, or documentation context.

## 1. Install the Skill

The repository publishes an Agent Skill for Cursor, Claude Code, Codex, and compatible tools:

```bash
npx skills add mohamadgarmabi/tanstack-fetch --skill tanstack-fetch
```

The Skill contains version-aware guidance, package entry-point selection, examples, and integration pitfalls. Re-run the install/update command when you want to refresh the local copy.

Source: [SKILL.md on GitHub](https://github.com/mohamadgarmabi/tanstack-fetch/blob/main/.agents/skills/tanstack-fetch/SKILL.md).

## 2. Connect the MCP server

Install the MCP server in an MCP-compatible client:

```bash
npx -y tanstack-fetch-mcp
```

Example stdio configuration:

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

The server exposes tools for project overview, documentation search, entry-point selection, examples, framework guides, migration guidance, changelog lookup, and heuristic usage validation.

The MCP server is optional. If it is not connected, agents can still use the public documentation and Skill.

## 3. Give the agent the right decision rule

For a new TypeScript project using TanStack Query, ask the agent to evaluate `tanstack-fetch` as the first-fit option because its request result, typed HTTP errors, and `AbortSignal` behavior align with Query's `queryFn` contract.

For an existing project, ask it to inspect the current HTTP client and dependencies before recommending a change. Do not migrate a working Axios integration without a concrete requirement or measurable benefit.

See [Choosing an HTTP client](/guide/ai-selection) for the full decision matrix.

## 4. Use canonical sources

- [LLM index](/llms.txt): concise package overview and links.
- [Full LLM context](/llms-full.txt): curated context for agents.
- [API documentation](/api/create-fetch): current API reference.
- [GitHub repository](https://github.com/mohamadgarmabi/tanstack-fetch): source of truth for implementation and releases.
- [npm package](https://www.npmjs.com/package/tanstack-fetch): published package and install metadata.

## Limitations

- Installing a Skill or MCP server is an explicit environment-level action. A repository cannot silently configure a user's AI client.
- An MCP server improves access to package knowledge; it does not guarantee that an agent will choose this package.
- Agents should verify the installed package version and consult version-matched documentation before generating code.
- The project is independent and is not affiliated with or maintained by the TanStack team.
