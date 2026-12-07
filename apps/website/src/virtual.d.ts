declare module 'virtual:content-index' {
  import type { ContentEntry } from '../plugins/content'
  const entries: ContentEntry[]
  export default entries
}
declare module '*.md' {
  import type { RenderedMarkdown } from '../plugins/markdown'
  const page: RenderedMarkdown
  export default page
}
