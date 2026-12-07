# Implementation Plan: Home Page Liquid Glass Redesign

**Branch**: `001-home-liquid-glass-redesign` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-home-liquid-glass-redesign/spec.md`

## Summary

Condense the docs home page from 13 sections to 5 (hero, three numbered highlights, install with
quickstart, mocks and samples, close and footer) and restyle it with the reference site's measured
tokens: Geist / Cal Sans type, near-black or near-white background, hairline section rules, and the
vendored Liquid Glass engine for glass surfaces. No new components and no new dependencies: the plan
reuses existing home components, deletes six, and changes one font import plus the home CSS.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: TanStack Start (static prerender), Tailwind CSS 4, vendored Liquid Glass
components (`@ui-sdk/react`); all already installed

**Storage**: N/A

**Testing**: No website test runner. `typecheck` + `build`, plus the link and sample checks and the
Lighthouse pass in [quickstart.md](quickstart.md)

**Target Platform**: Static site on GitHub Pages; evergreen browsers, WebGL2 optional

**Project Type**: Web app (docs site) inside the Nx monorepo

**Performance Goals**: First screen usable in 2.5 seconds on a mid-range phone; CLS < 0.1

**Constraints**: Vendored `components/liquid-glass/*` untouched; static prerender; WCAG 2.2 AA;
light and dark themes; sample content byte-identical

**Scale/Scope**: 1 route (`/`), about 20 files in `apps/website/src/components/home` and
`apps/website/src/styles`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I. Transport, not state | Pass | No library code changes |
| II. Small entry points | Pass | No package changes; core size unaffected |
| III. Tests for behavior changes | Pass | No library behavior changes; site checks in quickstart |
| IV. Stable, documented API | Pass | No API change; no CHANGELOG entry (site only) |
| V. Independent identity | Pass | Copy reviewed for "official TanStack" wording (FR-013) |
| Docs site: vendored liquid-glass | Pass | Used through the existing `LiquidGlass.tsx` wrapper only |
| Docs site: static prerender | Pass | Contract requires all text in initial HTML |
| Docs site: WCAG 2.2 AA | Pass | Contract and quickstart step 6 |
| Quality gate | Pass | `nx run-many -t typecheck lint test build` in quickstart step 2 |

Post-design re-check: still all pass; no complexity to justify.

## Project Structure

### Documentation (this feature)

```text
specs/001-home-liquid-glass-redesign/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/home-page.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/website/src/
├── components/home/
│   ├── HomeLanding.tsx      # render 5 sections instead of 13
│   ├── HomeHero.tsx         # restyle; install selector moves out
│   ├── HomeHeroConsole.tsx  # kept as the hero glass demo
│   ├── HomeFeatures.tsx     # 3 numbered highlights (Fig 0.1-0.3)
│   ├── HomeQuick.tsx        # install selector + quickstart
│   ├── HomeShowcase.tsx     # restyle only
│   ├── HomePlay.tsx         # restyle only
│   ├── HomeBlitz.tsx        # restyle only
│   ├── HomeClose.tsx        # restyle; footer links for removed topics
│   ├── home.content.ts      # delete exports used only by removed sections
│   └── HomeBlocks|Band|Why|Packages|Agents|Compare.tsx   # DELETE
└── styles/
    ├── legacy-custom.css    # font import: Geist, Geist Mono, Cal Sans
    ├── home.css, hero.css, sections.css   # new tokens; drop rules of removed sections
    └── blocks.css           # DELETE (and its @import in src/styles.css)
```

**Structure Decision**: Edit in place inside `apps/website`. No new files except the spec artifacts.

## Complexity Tracking

None.
