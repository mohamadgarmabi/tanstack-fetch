# Quickstart: Validate the Home Page Redesign

## Prerequisites

- `pnpm install` at the repo root.
- Chrome DevTools MCP available (for the audit step), or Chrome with Lighthouse.

## 1. Capture the "before" sample content

Run once on `main`, before the change:

```bash
cd apps/website && pnpm run build
grep -o '<pre[^>]*>.*</pre>' dist/client/index.html | shasum > /tmp/home-samples.before
```

## 2. Build and check

```bash
pnpm exec nx run-many -t typecheck lint test build
cd apps/website && pnpm run build
```

Expected: all targets pass; `dist/client/index.html` exists.

## 3. Samples unchanged (FR-004, SC-002)

```bash
grep -o '<pre[^>]*>.*</pre>' dist/client/index.html | shasum | diff - /tmp/home-samples.before
```

Expected: no output. Only the first showcase tab is prerendered; check the other tabs by hand in
step 5.

## 4. No broken internal links (SC-008)

```bash
grep -o 'href="/[^"#?]*' dist/client/index.html | cut -c7- | sort -u | while read p; do
  [ -e "dist/client${p%/}/index.html" ] || [ -e "dist/client$p" ] || echo "BROKEN $p"
done
```

Expected: no `BROKEN` lines.

## 5. Manual run (`pnpm run dev:web`, open http://localhost:3000)

- First screen shows headline, one line of description, get started and docs actions, and the glass
  console (US1).
- Each Playground tab runs; each showcase tab (including Mocks) shows its code; StackBlitz links
  open (US2).
- Install: each package manager copies its command (US3).
- Page has 5 sections in the contract order (SC-007).

## 6. Fallback and accessibility (US4, SC-004, SC-006)

- Emulate `prefers-reduced-motion: reduce`; reload: no animation, glass is static.
- Disable WebGL (Chrome flag `--disable-webgl`); reload: no empty boxes.
- Run Lighthouse accessibility and performance in light and dark themes, desktop and mobile:
  accessibility 0 violations, CLS < 0.1.
- Tab through the page: every control reachable, focus visible.
