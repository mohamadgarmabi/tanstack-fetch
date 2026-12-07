# Feature Specification: Home Page Liquid Glass Redesign

**Feature Branch**: `001-home-liquid-glass-redesign` (spec directory; no branch created by this command)

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Redesign the docs site home page (apps/website) in the visual style of https://liquidglass.onemorethink.dev/. Keep the existing mock and sample sections on the home page."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First-time visitor understands the library at a glance (Priority: P1)

A developer lands on the tanstack-fetch home page for the first time. They see a calm, editorial page
in the style of the reference site: a short headline, one supporting line, a live glass demo in the
hero, and a clear path to install and the docs. Within one screen they know what the library is
(typed HTTP transport for TanStack Query) and how to start.

**Why this priority**: The home page is the main entry point; the redesign exists to make this first
impression clearer and more distinctive.

**Independent Test**: Load the home page on desktop and mobile with no prior context; a reviewer can
state what the library does and find the install command and docs link without scrolling past the
first screen.

**Acceptance Scenarios**:

1. **Given** a visitor on a desktop browser, **When** the home page loads, **Then** the first screen
   shows the headline, a one-line description, a primary "get started" action, and an interactive
   glass element in the hero.
2. **Given** a visitor on a phone, **When** the home page loads, **Then** the same content is
   readable without horizontal scrolling and the primary action is visible on the first screen.
3. **Given** a visitor, **When** they read any page copy, **Then** nothing describes the project as
   an official TanStack package.

---

### User Story 2 - Visitor tries the mock-backed playground and code samples (Priority: P1)

A developer wants proof before installing. They scroll to the playground, click an HTTP status, open
a WebSocket, WebTransport or NDJSON stream against the in-browser mock servers, and read the code
samples (including the Mocks sample) to see the same client in use.

**Why this priority**: The user explicitly asked to keep these sections; they are the page's proof
that the library works and must not regress during the visual change.

**Independent Test**: On the redesigned page, run every playground tab and open every code-sample tab;
each produces the same behavior and content as before the redesign.

**Acceptance Scenarios**:

1. **Given** the redesigned page, **When** a visitor opens each playground tab (HTTP status,
   WebSocket, WebTransport, NDJSON), **Then** each demo runs against the mock servers with the same
   results as before the redesign.
2. **Given** the redesigned page, **When** a visitor opens each code-sample tab, including Mocks,
   **Then** the same code and file names are shown as before, restyled to match the new look.
3. **Given** the redesigned page, **When** a visitor opens a StackBlitz example link, **Then** it
   opens the same example as before.

---

### User Story 3 - Visitor copies the install command (Priority: P2)

A developer ready to try the library chooses their package manager in a tabbed selector, as on the
reference site, and copies the install command in one action.

**Why this priority**: Converts interest into usage, but depends on Story 1's clarity first.

**Independent Test**: Select each package manager tab and copy; the clipboard holds the correct
command for that manager.

**Acceptance Scenarios**:

1. **Given** the install section, **When** a visitor selects pnpm, npm, yarn or bun and presses copy,
   **Then** the matching install command is copied and a visible, screen-reader-announced
   confirmation appears.

---

### User Story 4 - Visitor with limited device capability or accessibility needs (Priority: P2)

A visitor uses a browser without the graphics capability the glass effect needs, has reduced motion
enabled, or navigates by keyboard or screen reader. They get the full content in a plain,
non-animated style with no blank or broken areas.

**Why this priority**: The reference style depends on rich graphics; the constitution requires
WCAG 2.2 AA and reduced-motion support.

**Independent Test**: Load the page with the glass effect unavailable and with reduced motion on; all
sections render with readable fallback styling, and a keyboard-only pass reaches every interactive
element with a visible focus indicator.

**Acceptance Scenarios**:

1. **Given** a browser where the glass effect is unavailable, **When** the page loads, **Then** every
   glass surface shows a static fallback with the same content and no empty boxes.
2. **Given** reduced motion is enabled, **When** the page loads, **Then** no decorative animation
   plays and the glass surfaces are static.
3. **Given** a keyboard-only visitor, **When** they tab through the page, **Then** every link, tab
   and button is reachable in reading order with a visible focus indicator.

---

### Edge Cases

- The glass effect fails to start or loses its graphics context mid-session: surfaces fall back to
  the static style without a page reload.
- Text placed on translucent glass over busy backgrounds: contrast still meets WCAG 2.2 AA.
- A playground demo is running when the visitor scrolls away: it keeps working when they return, and
  off-screen animation pauses as it does today.
- Very narrow screens (320px wide): tabbed selectors and code samples scroll or wrap without
  breaking the layout.
- JavaScript disabled or still loading: the prerendered page shows all text content, links and code
  samples; only interactive demos wait for scripts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The home page MUST use a plain, developer-first look: solid dark panels with visible
  borders and no glass, blur or refraction; the reference site's sparse editorial layout, type,
  generous spacing, short copy, and numbered figure-style labels for feature items. (Amended
  2026-12-07: glass removed.)
- **FR-002**: The hero MUST contain a headline, a one-line description, a primary action to get
  started, a secondary action to the docs, and one interactive request demo (the live console).
- **FR-003**: The home page MUST keep the Playground section (HTTP status, WebSocket, WebTransport and
  NDJSON demos running against in-browser mock servers) with unchanged behavior.
- **FR-004**: The home page MUST keep the code-sample sections, including the Mocks sample and the
  StackBlitz examples, with unchanged code content and links.
- **FR-005**: The home page MUST provide an install section with a package-manager selector (pnpm,
  npm, yarn, bun) and a one-action copy of the selected command.
- **FR-006**: The page MUST be condensed to the reference site's shorter structure, in this order:
  hero; three numbered feature highlights; install with the 30-second quickstart; mock playground
  and code samples (including StackBlitz examples); closing call to action and footer. The other
  current sections (Building blocks, Band, Why not axios, the 15-card Features grid, Entry points,
  For AI agents, Comparison) MUST be removed from the home page. Their topics stay reachable
  through links to existing docs, guide or blog pages in the footer or the relevant kept section;
  no new pages are created.
- **FR-007**: The kept mock and sample content MUST be exactly: the Playground, the What-you-get
  code-sample tabs (including Mocks), the StackBlitz examples, and the 30-second quickstart code,
  each with unchanged code content and behavior.
- **FR-008**: With reduced motion on, no decorative animation plays; all content stays visible.
- **FR-009**: The page MUST meet WCAG 2.2 AA, including text contrast on panels, visible focus
  indicators and keyboard access to all controls.
- **FR-010**: The page MUST remain fully prerendered: all text, links and code samples are present in
  the initial HTML.
- **FR-011**: The page MUST keep existing SEO metadata (title, description, social preview) and all
  existing outbound links that remain on the page (docs, guides, blog, npm, GitHub, changelog).
- **FR-012**: The page MUST use the site's dark theme (the site has no light theme).
- **FR-013**: Page copy MUST NOT describe the project as an official TanStack package.
- **FR-014**: The site header MUST show the GitHub star count and monthly npm downloads, each linking
  to its source, with build-time values in the prerendered HTML and live values in the browser.
- **FR-015**: The site MUST NOT filter content by framework: the framework picker is removed and every
  page shows the sections for all frameworks.

### Key Entities

- **Home section**: a block of the page with an eyebrow label, a heading, optional lead text and
  content; has a position in the page order and a kept/restyled/condensed/removed status.
- **Code sample**: a named tab with one or more files (file name and code) and a lead sentence.
- **Playground demo**: an interactive tab (HTTP status, WebSocket, WebTransport, NDJSON) that talks to
  an in-browser mock server.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 5-person hallway test, at least 4 people correctly describe what the library does
  within 10 seconds of the page loading.
- **SC-002**: 100% of playground tabs and code-sample tabs that exist today work and show the same
  content after the redesign.
- **SC-003**: The first screen is usable (headline and primary action visible and clickable) within
  2.5 seconds on a mid-range phone over a fast 4G connection.
- **SC-004**: An automated accessibility audit of the home page reports zero WCAG 2.2 AA violations,
  in both light and dark themes.
- **SC-005**: With the glass effect disabled, a visual review finds zero empty or broken areas.
- **SC-006**: Layout shift during load stays below 0.1 on desktop and mobile.
- **SC-007**: The home page has at most 6 top-level sections, down from 13.
- **SC-008**: Zero broken links on the home page after removed sections are dropped.

## Clarifications

### Session 2026-12-07

- Q: Keep all 13 sections restyled, or condense to the reference structure? → A: Condense (B):
  hero, 3 numbered features, install, playground and samples, footer.
- Change request: remove the liquid glass effect site-wide for a plain UI suited to developers and AI
  agents; remove the framework filter so content shows for every framework; show GitHub stars and
  downloads in the header. → FR-001, FR-002, FR-008, FR-012 amended; FR-014, FR-015 added.
- Q: Which sections count as "mock and sample"? → A: Playground, code-sample tabs with Mocks,
  StackBlitz examples, and the 30-second quickstart (B).

## Assumptions

- "Mock and sample" means the Playground (mock-server demos), the code-sample tabs including Mocks,
  the StackBlitz examples, and the 30-second quickstart (confirmed, FR-007).
- The three numbered feature highlights are chosen from the existing feature content during
  planning; no new marketing copy is invented.
- Existing docs, guide and blog pages already cover the removed sections' topics (comparison,
  entry points, AI agents); if one is missing, its link is dropped rather than a page created.
- The site already ships the same Liquid Glass component set the reference site is built with; the
  redesign reuses it and does not modify the vendored components (constitution).
- The reference site's exact colors, typography and corner radii are taken from visual inspection
  during planning; the extracted page text did not include them.
- Content (copy, code samples, links, version numbers) stays sourced from the existing home content;
  only wording that the new layout requires is shortened.
- Other site pages (docs, blog, guides) and the site header and navigation are out of scope, except
  where the home hero needs them.
- The reference site's donation banner and language toggle are not copied.
