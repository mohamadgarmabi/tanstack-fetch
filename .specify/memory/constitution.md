<!--
Sync Impact Report
- Version change: (unfilled template) → 1.0.0
- Modified principles: none (first ratification)
- Added principles:
  I. Transport, Not State
  II. Small Entry Points
  III. Tests for Every Behavior Change
  IV. Stable, Documented Public API
  V. Independent Identity
- Added sections: Documentation Site Constraints; Development Workflow & Quality Gates; Governance
- Removed sections: none
- Templates: plan/spec/tasks templates read this file at runtime; none modified by this command
- Deferred TODOs: none
- Deferred non-governance intent: home page redesign (see /speckit-specify)
Remove this comment before committing the constitution.
-->

# tanstack-fetch Constitution

## Core Principles

### I. Transport, Not State

tanstack-fetch is a typed HTTP transport for TanStack Query. It MUST NOT become a state manager.

- Request functions MUST return data on success and MUST throw `FetchError` on HTTP failure.
  Results MUST NOT be wrapped as `{ data }`.
- Every request API MUST accept and honor an `AbortSignal`. Abort and timeout MUST reject with
  `AbortError` / `TimeoutError`, not `FetchError`.
- Adapter hooks such as `useFetch()` MUST only inject the client; they MUST NOT perform requests.

Rationale: Query owns caching and state; the library stays predictable inside `queryFn` and
`mutationFn`.

### II. Small Entry Points

- The slim HTTP core (`tanstack-fetch`) MUST stay small. Any change that grows its gzip size
  MUST report the before/after numbers from `pnpm --filter tanstack-fetch run size` in the PR.
- New capabilities MUST ship behind a subpath export (`/plugins`, `/sse`, `/live`, `/mock`,
  `/trpc`, `/devtools`, framework adapters) rather than in the core.
- The package MUST stay `sideEffects: false`. Framework and integration libraries MUST be
  optional peer dependencies, never runtime dependencies.

Rationale: users pay only for the entry points they import.

### III. Tests for Every Behavior Change

- Every behavior change or bug fix MUST add or update a test in `packages/tanstack-fetch/test/`.
- A bug fix MUST include a test that fails without the fix.

Rationale: the library sits on every request path of its users; regressions are costly.

### IV. Stable, Documented Public API

- The public API MUST follow semantic versioning. Breaking changes require a MAJOR release and
  a migration note.
- Every user-visible change MUST add a line to `CHANGELOG.md` under the next version.
- API changes MUST update the docs in `apps/website/content/` and keep `llms.txt` /
  `llms-full.txt` and the `ai/` context in step.

Rationale: humans and AI agents both learn the library from these documents.

### V. Independent Identity

The project MUST NOT be described as an official TanStack package, in code, docs, the website,
or published metadata.

Rationale: accuracy toward users and respect for the TanStack trademark.

## Documentation Site Constraints

- The docs site is `apps/website` (TanStack Start, static prerender, shadcn + Liquid Glass UI).
  It MUST build as a static prerender with `pnpm run docs:build`.
- `apps/website/src/components/liquid-glass/*` is vendored from the Liquid Glass registry and
  MUST NOT be edited. Changes go in wrapping components.
- Generated files MUST NOT be edited by hand: `apps/website/public/skills` (source:
  `.agents/skills/`), `apps/website/public/ai` and `apps/website/public/agents.json`
  (source: `ai/`, via `scripts/sync-ai.mjs`).
- Markdown content lives in `apps/website/content/`.
- Site UI MUST meet WCAG 2.2 AA: visible focus, sufficient contrast (including on glass
  surfaces), and respect for `prefers-reduced-motion`.

## Development Workflow & Quality Gates

- Repository: Nx monorepo with pnpm workspaces (`packages/tanstack-fetch`, `packages/mcp`,
  `apps/website`).
- Before a change is complete, `pnpm exec nx run-many -t typecheck lint test build` MUST pass.
- PRs MUST stay focused: one fix or feature per PR.
- Contributions are released under the MIT License and follow the Code of Conduct.

## Governance

- This constitution supersedes other practice documents where they conflict. `AGENTS.md` and
  `CONTRIBUTING.md` hold runtime guidance and MUST stay consistent with it.
- Amendments are made through `/speckit-constitution` in a dedicated PR that states the reason
  and the version bump.
- Versioning: MAJOR for removing or redefining a principle, MINOR for adding a principle or
  section or materially expanding guidance, PATCH for clarifications and wording.
- Every plan (`/speckit-plan`) and every PR review MUST check compliance with these principles.
  Any deviation MUST be justified in the plan's complexity tracking.

**Version**: 1.0.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-07
