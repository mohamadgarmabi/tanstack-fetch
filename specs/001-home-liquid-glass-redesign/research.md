# Research: Home Page Liquid Glass Redesign

## R1. Reference visual language

- **Decision**: Match the reference's measured tokens (read from computed styles on 2026-12-07):
  - Body text: Geist 16/24; lead paragraphs 19px, muted (`rgb(142,143,152)` dark), max ~504px.
  - Headings: Cal Sans 400. Hero h1 104px / line-height 1 / letter-spacing -1.5%; section h2 48px,
    max ~590px wide.
  - Mono (code, tabs, figure labels, small buttons): Geist Mono 12-13px.
  - Dark page background `#08090a`, foreground `#f4f4f5`. Light background `#fbfbfc`, foreground
    `#0b0b0c`. Brand `#3291ff`, focus ring `#2788f5`.
  - Sections are full-width bands separated by 1px `border-top` hairlines (`--rail`), not cards.
  - Small controls use a 6px radius. Glass is drawn by one shared WebGL canvas.
- **Rationale**: Measured values are cheaper and more accurate than describing the style by eye.
- **Alternatives considered**: A screenshot-only redesign was rejected: it leads to guessed values.

## R2. Glass rendering

- **Decision**: Reuse the vendored Liquid Glass components (`GlassCard`, `GlassTabs`,
  `GlassButton`) through the existing `components/home/LiquidGlass.tsx` wrapper. Do not edit
  `components/liquid-glass/*` (constitution). The engine already provides the CSS fallback when
  WebGL2 is unavailable or reduced motion is on.
- **Rationale**: It is the same library the reference site is built with, and it is already
  installed and used by the hero, showcase and band.
- **Alternatives considered**: CSS `backdrop-filter` glass was rejected: it would duplicate what the
  engine already does and would look different from the reference.

## R3. Fonts

- **Decision**: Replace the Inter / JetBrains Mono Google Fonts import in
  `src/styles/legacy-custom.css` with Geist, Geist Mono and Cal Sans from the same Google Fonts URL,
  with `display=swap`.
- **Rationale**: One import line changes; no new package, no new host.
- **Alternatives considered**: Self-hosting with the `geist` npm package was rejected: it adds a
  dependency and does not include Cal Sans.

## R4. Section mapping (13 → 5)

- **Decision**:

  | New section | Built from | Change |
  |---|---|---|
  | Hero | `HomeHero` + `HomeHeroConsole` | Restyle; move the install selector out to Install |
  | Built for queryFn (Fig 0.1-0.3) | `HomeFeatures` | Show 3 items from `features`, numbered, no grid |
  | Install | `HomeQuick` + install selector from `HomeHero` | Merge |
  | Mocks and samples | `HomeShowcase`, `HomePlay`, `HomeBlitz` | Restyle only; code and behavior unchanged |
  | Close and footer | `HomeClose` | Restyle; footer links cover removed topics |

  Removed: `HomeBlocks`, `HomeBand`, `HomeWhy`, `HomePackages`, `HomeAgents`, `HomeCompare`, their
  styles (`blocks.css` and their rules in `home.css` / `sections.css`), and the content exports used
  only by them.
- **Rationale**: Matches the spec order (FR-006) with the fewest new files: zero new components.

## R5. Where removed topics go

- **Decision**: Existing pages already cover every removed topic. Footer links point there:

  | Removed section | Existing page |
  |---|---|
  | Why not axios, Comparison | `/guide/why`, `/guide/comparison` |
  | Entry points | `/packages` |
  | For AI agents | `/guide/ai-agents`, `/guide/mcp` |
  | Building blocks | `/guide/plugins`, `/guide/sse`, `/guide/websocket` |
  | Band (version, runtimes) | `/blog` changelog link in the hero badge |

- **Rationale**: No new pages (spec assumption). Add only the links that `footerColumns` lacks.

## R6. Verification

- **Decision**: The site has no test runner. Verify with `typecheck` and `build` (static prerender),
  a one-off link check over `dist` (see quickstart), and a Lighthouse / accessibility pass with the
  Chrome DevTools MCP in light and dark themes, with reduced motion on and off.
- **Rationale**: Adding a test framework for a visual change is not justified (constitution III
  covers library behavior; no library code changes).
- **Alternatives considered**: Playwright visual tests were rejected: a new dependency for one page.
