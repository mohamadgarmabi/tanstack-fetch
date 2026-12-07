# UI Contract: Home Page (`/`)

What the prerendered `/` page MUST expose after the redesign.

## Structure

- Exactly one `<h1>`; at most 6 top-level children of `.home-wrap` (SC-007).
- Section order: hero, highlights, install, mocks and samples, close and footer.

## Kept behavior (must not change)

- Playground tabs `HTTP status`, `WebSocket`, `WebTransport`, `NDJSON` use `role="tablist"` /
  `role="tab"` with `aria-selected`, and each runs against the in-browser mocks.
- Every showcase tab (including `Mocks`) shows the same file names and code as before.
- StackBlitz links have the same URLs as before.
- Install selector offers pnpm, npm, yarn and bun; copy puts the matching command on the clipboard
  and announces it through a live region.

## Fallback and accessibility

- With WebGL2 unavailable or `prefers-reduced-motion: reduce`, every glass surface shows the
  engine's CSS fallback; no empty boxes.
- All text, links and code are in the initial HTML (prerender).
- WCAG 2.2 AA in light and dark themes; visible focus on every interactive element.

## Metadata

- `homeHead()` output (title, description, social image) is unchanged.
