// Copies repo-level README / LICENSE / CHANGELOG into packages/tanstack-fetch so npm publishes them.
import { copyFileSync } from 'node:fs'
for (const f of ['README.md', 'LICENSE', 'CHANGELOG.md']) {
  copyFileSync(new URL(`../${f}`, import.meta.url), new URL(`../packages/tanstack-fetch/${f}`, import.meta.url))
}
