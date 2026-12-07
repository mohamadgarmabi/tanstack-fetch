type CodeFile = {
  name: string
  code: string
}

type ShowcaseOutput = {
  name: string
  code: string
}

/** One slide in the hero "What's new" slider; `href` is the release blog post. */
type ReleaseItem = {
  version: string
  title: string
  text: string
  /** ISO day, e.g. `2026-10-30`. */
  date: string
  href: string
}

type ShowcaseItem = {
  id: string
  label: string
  lead: string
  files: CodeFile[]
  output: ShowcaseOutput
}

type FeatureItem = {
  title: string
  text: string
}

type PackageItem = {
  title: string
  spec: string
  text: string
  tags: string[]
  href: string
}

type FooterColumn = {
  title: string
  links: { label: string; href: string }[]
}

type StackBlitzLink = {
  label: string
  /** External StackBlitz URL — omit for docs-only rows (Nuxt, migrate scaffolds, …). */
  href?: string
  docs: string
}

export type {
  CodeFile,
  FeatureItem,
  FooterColumn,
  PackageItem,
  ReleaseItem,
  ShowcaseItem,
  ShowcaseOutput,
  StackBlitzLink,
}
