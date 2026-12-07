# Docs site (TanStack Start)

Source for https://mohamadgarmabi.github.io/tanstack-fetch/. It is a TanStack Start app with shadcn and Liquid Glass UI, statically prerendered for GitHub Pages under the `/tanstack-fetch` base path.

```bash
pnpm run dev:web      # from repo root, http://localhost:3000/tanstack-fetch/
pnpm run docs:build   # output: apps/website/dist/client
```

- Markdown pages: `content/` (VitePress-style `::: tip` containers and demo tags are still supported).
- Markdown pipeline: `plugins/markdown.ts` and `plugins/content.ts`.
- Live stats (npm downloads, GitHub stars) are fetched in the browser only when a component that shows them is on screen, and cached in `localStorage` (TanStack Query persister, 24 h, refetched after 15 min). Builds make no stats requests. `data/*.json` is the committed fallback shown in the prerendered HTML; refresh it with `pnpm --filter tanstack-fetch-website run stats:refresh`.
- `public/ai`, `public/agents.json` and `public/skills` are generated; edit `ai/` and `.agents/skills/` at the repo root instead.

## GitHub Pages (one-time)

Hard reload must show this docs site — **not** the root `README.md`.

If hard reload shows the README, Pages is pointed at `main`. Fix:

1. [Settings → Pages](https://github.com/mohamadgarmabi/tanstack-fetch/settings/pages)
2. **Source:** either
   - **GitHub Actions**, or
   - **Deploy from a branch** → **`gh-pages`** / **`/` (root)**
3. Do **not** choose `main` (that publishes `README.md`)
4. Push to `main` or re-run **Deploy Docs**
