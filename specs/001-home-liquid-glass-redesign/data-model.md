# Data Model: Home Page Liquid Glass Redesign

There is no stored data. The "model" is the home page content in
`apps/website/src/components/home/home.content.ts`, typed by `home.type.ts`. No type changes.

## Home section (page order)

| # | Section | Component | Content source | Status |
|---|---|---|---|---|
| 1 | Hero | `HomeHero`, `HomeHeroConsole` | inline copy, `PACKAGE_VERSION` | kept, restyled |
| 2 | Built for queryFn (Fig 0.1-0.3) | `HomeFeatures` | `features` (3 picked by title) | kept, cut to 3 |
| 3 | Install + 30-second start | `HomeQuick` | `quickstartCode`, install commands | merged |
| 4 | Mocks and samples | `HomeShowcase`, `HomePlay`, `HomeBlitz` | `showcase`, demos, `stackBlitzLinks` | kept, unchanged content |
| 5 | Close + footer | `HomeClose` | `footerColumns`, links | kept, links added |

Removed: Building blocks, Band, Why not axios, Entry points, For AI agents, Comparison.

## Rules

- Section 4 content (code strings, file names, tab ids, demo behavior, StackBlitz URLs) MUST be
  byte-identical before and after (FR-003, FR-004, FR-007).
- The three highlights are picked from `features` by title: "Query-shaped client",
  "Typed FetchError", "API mocks". No new copy.
- A content export is deleted only when no remaining file imports it (`grep` before deleting).
