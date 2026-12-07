# Tasks: Home Page Liquid Glass Redesign

**Input**: Design documents from `/specs/001-home-liquid-glass-redesign/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/home-page.md, quickstart.md

**Tests**: Not requested. Verification uses the quickstart checks (build, sample hash, link check,
Lighthouse), not new test files.

**Organization**: Tasks are grouped by user story so each can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: Which user story the task belongs to (US1-US4)

## Path Conventions

All source paths are under `apps/website/src/`. Spec artifacts are under
`specs/001-home-liquid-glass-redesign/`.

---

## Phase 1: Setup

**Purpose**: Record the "before" state that later checks compare against.

- [X] T001 On the current `main`, run `pnpm run build` in `apps/website` and save the sample
  fingerprint to `/tmp/home-samples.before` per quickstart.md step 1 (data-model.md Home section #4
  rule: byte-identical samples)

---

## Phase 2: Foundational (blocking)

**Purpose**: Design tokens and the 5-section skeleton that every story builds on.

- [X] T002 Replace the Inter / JetBrains Mono Google Fonts `@import` with Geist, Geist Mono and
  Cal Sans (`display=swap`) in `apps/website/src/styles/legacy-custom.css` (research.md R3)
- [X] T003 Add the reference tokens from research.md R1 (background, foreground, muted, brand,
  ring, rail hairline; dark and light values; Cal Sans heading and Geist body font stacks) as CSS
  custom properties scoped to `.home-landing`, for both themes, in `apps/website/src/styles/home.css`
- [X] T004 Render only Hero, Features, Quick, Showcase, Play, Blitz and Close, in that order, and
  remove the imports of Blocks, Band, Why, Packages, Agents and Compare in
  `apps/website/src/components/home/HomeLanding.tsx` (data-model.md Home section table)
- [X] T005 Style each `.home-wrap > section` as a full-width band with a 1px `--rail` top border,
  generous vertical spacing, Cal Sans h2 (48px, max ~590px) and muted 19px lead text (max ~504px)
  in `apps/website/src/styles/sections.css`

**Checkpoint**: Page builds and shows the 5-section order in the new type and colors.

---

## Phase 3: User Story 1 - First-time visitor understands the library at a glance (P1) 🎯 MVP

**Goal**: A sparse, editorial hero that says what the library is and how to start.

**Independent Test**: Load `/` on desktop and on a 375px phone: headline, one-line description,
"get started" and docs actions, and the glass console are on the first screen.

- [X] T006 [US1] Cut the hero to: Cal Sans h1 (104px desktop, fluid down to about 44px on phones),
  one muted subtitle line, a primary "Get started" link to `/guide/getting-started`, a secondary
  Docs link to `/docs`, and `HomeHeroConsole` as the glass demo; move the install selector block
  (the `LiquidGlass` with `home-install-wrap`) out of the hero in
  `apps/website/src/components/home/HomeHero.tsx`
- [X] T007 [US1] Restyle the hero layout, h1 letter-spacing (-1.5%) and console placement to match
  research.md R1; delete hero rules that no longer match any element in
  `apps/website/src/styles/hero.css`
- [X] T008 [P] [US1] Show exactly three items from `features`, picked by title ("Query-shaped
  client", "Typed FetchError", "API mocks", data-model.md Rules), as a numbered list with Geist Mono
  "Fig 0.1"-"Fig 0.3" labels instead of the 15-card grid in
  `apps/website/src/components/home/HomeFeatures.tsx`
- [X] T009 [P] [US1] Replace the features grid styles with the numbered three-column layout (one
  column on phones) in `apps/website/src/styles/home.css`
- [X] T010 [US1] Check all hero and highlight copy: no wording that calls the project an official
  TanStack package (FR-013) in `apps/website/src/components/home/HomeHero.tsx`

**Checkpoint**: US1 independently testable (quickstart step 5, first bullet).

---

## Phase 4: User Story 2 - Mock playground and code samples kept (P1)

**Goal**: Playground, showcase tabs (including Mocks) and StackBlitz examples restyled with the
same content and behavior.

**Independent Test**: Every Playground tab runs; every showcase tab shows the same code; quickstart
step 3 prints nothing.

- [X] T011 [P] [US2] Restyle the showcase tabs and code panel (Geist Mono 13px code, 6px-radius
  mono tab buttons, glass panel through `LiquidGlass`) without changing `showcase` data, tab ids or
  file names (data-model.md Home section #4 rule) in
  `apps/website/src/components/home/HomeShowcase.tsx` and `apps/website/src/styles/sections.css`
- [X] T012 [P] [US2] Restyle the Playground tabs to the same mono tab style; keep `role="tablist"`,
  `role="tab"` and `aria-selected` and the demo components unchanged (contracts/home-page.md
  "Kept behavior") in `apps/website/src/components/home/HomePlay.tsx` and
  `apps/website/src/styles/components.css`
- [X] T013 [P] [US2] Restyle the StackBlitz links as a plain list in the reference style; keep
  every URL from `stackBlitzLinks` in `apps/website/src/components/home/HomeBlitz.tsx` and
  `apps/website/src/styles/home.css`
- [X] T014 [US2] Run quickstart.md step 3 (sample fingerprint) and click through every showcase and
  Playground tab in `pnpm run dev:web`

**Checkpoint**: US1 and US2 both work.

---

## Phase 5: User Story 3 - Copy the install command (P2)

**Goal**: Package-manager tabs (pnpm, npm, yarn, bun) with one-action copy, next to the quickstart.

**Independent Test**: Each tab copies its command and announces "Copied".

- [X] T015 [US3] Move the install selector (state, `INSTALL_COMMANDS`, copy handler and markup)
  from `HomeHero.tsx` into `apps/website/src/components/home/HomeQuick.tsx`, above
  `quickstartCode`; keep `role="tablist"` and add an `aria-live="polite"` status for the copied
  message (contracts/home-page.md)
- [X] T016 [US3] Restyle the install block and quickstart code as one section ("Install in one
  command" style, mono tabs) in `apps/website/src/styles/home.css`

**Checkpoint**: US1-US3 work.

---

## Phase 6: User Story 4 - Fallback and accessibility (P2)

**Goal**: No blank areas without WebGL2 or with reduced motion; WCAG 2.2 AA in both themes.

**Independent Test**: quickstart.md step 6.

- [X] T017 [US4] Under `@media (prefers-reduced-motion: reduce)`, turn off the decorative
  animations still used by the kept sections (hero, `.fx-spotlight`) in
  `apps/website/src/styles/hero.css` and `apps/website/src/styles/home.css`
- [X] T018 [US4] Add a visible `:focus-visible` ring (2px `--ring`, offset 2px) for links, tabs
  and buttons inside `.home-landing` in `apps/website/src/styles/home.css`
- [X] T019 [US4] Check contrast of muted text on glass surfaces in light and dark themes; raise the
  muted token in `apps/website/src/styles/home.css` if any pair is below 4.5:1
- [X] T020 [US4] Run quickstart.md step 6 (reduced motion, WebGL disabled, Lighthouse in both
  themes on desktop and mobile, keyboard pass) and fix any violation found

**Checkpoint**: All four stories pass.

---

## Phase 7: Polish & Cleanup

- [X] T021 Add footer links for removed topics that `footerColumns` lacks: `/guide/why` and
  `/guide/ai-agents` (research.md R5) in `apps/website/src/components/home/home.content.ts`
- [X] T022 Delete `HomeBlocks.tsx`, `HomeBand.tsx`, `HomeWhy.tsx`, `HomePackages.tsx`,
  `HomeAgents.tsx` and `HomeCompare.tsx` in `apps/website/src/components/home/`, after `grep`
  confirms nothing else imports them
- [X] T023 Remove the exports used only by the deleted components (`CHANGELOG_URL`,
  `MCP_DOCS_URL`, `MCP_NPM_URL`, `compareRows`, `integrations`, `runtimes`, `whyAxios`) and their
  definitions in `apps/website/src/components/home/home.content.ts`; keep `packages` and `NPM_URL`
  (used elsewhere)
- [X] T024 Delete `apps/website/src/styles/blocks.css` and its `@import` in
  `apps/website/src/styles.css`; remove `.home-blocks`, `.home-band`, `.home-why`,
  `.home-packages`, `.home-agents` and `.home-compare` rules from `apps/website/src/styles/home.css`,
  `apps/website/src/styles/sections.css` and `apps/website/src/styles/legacy-custom.css`
- [X] T025 Run quickstart.md steps 2 and 4 (full `nx run-many` gate and link check) and confirm at
  most 6 children in `.home-wrap` (SC-007)

---

## Phase 8: Change Request (2026-12-07): plain UI, no framework filter, header stats

- [X] T026 Remove every glass wrapper and `GlassBadge`; delete `apps/website/src/components/home/LiquidGlass.tsx`; solid header in `apps/website/src/components/layout/Header.tsx` (spec FR-001)
- [X] T027 Replace the glass layer with solid panels and no backdrop blur in `apps/website/src/styles/home-theme.css` (renamed from home-glass.css); prune dead `.liquid-glass` rules
- [X] T028 Remove the framework filter: delete `apps/website/src/lib/framework.tsx` and `apps/website/src/components/layout/FrameworkPicker.tsx`; unfilter Sidebar, DocPage, markdown sections and the root provider (spec FR-015)
- [X] T029 Show GitHub stars and monthly npm downloads in `apps/website/src/components/layout/Header.tsx`, restoring `apps/website/src/lib/queries/github.ts` (spec FR-014)

## Implementation Notes

- T002: `legacy-custom.css` is not imported; fonts were added to the site font request in
  `apps/website/src/routes/__root.tsx` instead (Geist, Geist Mono, Cal Sans; only the home page uses them).
- T003/T019: the site is dark-only, so only dark tokens exist. The site orange stays the accent.
- T014/T020: Playground styles were never loaded (stranded in `legacy-custom.css`); moved to
  `apps/website/src/styles/playground.css`. Lighthouse accessibility 97: the remaining contrast
  flag is the showcase fade-in measured mid-animation (11-15:1 once visible).
- T022: also deleted the now-unused `HomeReleases.tsx` and `components/backgrounds/FlickeringGrid.tsx`.

## Dependencies & Execution Order

### Phase Dependencies

- Setup (T001) MUST run before any edit, on unchanged `main`.
- Foundational (T002-T005) blocks all stories.
- US1 and US2 can run in parallel after Phase 2. US3 depends on T006 (selector removed from hero)
  only for the move; US4 runs after US1-US3 since it audits their output.
- Polish runs last. T022-T024 must follow T004 (no remaining imports).

### Within Each Story

- Component change before its CSS cleanup; verification task last.

### Parallel Opportunities

- T008 + T009 (features) alongside T006-T007 (hero).
- T011, T012, T013 touch different components: run together.

## Parallel Example: User Story 2

```text
T011 HomeShowcase.tsx + sections.css
T012 HomePlay.tsx + components.css
T013 HomeBlitz.tsx + home.css
```

## Implementation Strategy

### MVP First

Phases 1-3 give a shipped new hero and highlights on the 5-section page. Stop and check US1.

### Incremental Delivery

Add US2 (samples restyled), then US3 (install), then US4 (audit), then cleanup. Each step keeps
the page building and the samples unchanged.

## Notes

- Never edit `apps/website/src/components/liquid-glass/*` (constitution).
- Do not commit `/tmp/home-samples.before`.
