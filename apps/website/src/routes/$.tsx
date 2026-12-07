import { createFileRoute, notFound } from '@tanstack/react-router'
import { DocPage } from '@/components/layout/DocPage'
import { NotFound } from '@/components/layout/NotFound'
import { getEntry, loadPage } from '@/lib/content'
import { entryHead } from '@/lib/seo'

export const Route = createFileRoute('/$')({
  loader: async ({ params }) => {
    const entry = getEntry(`/${params._splat ?? ''}`)
    if (!entry) throw notFound()
    return { entry, page: await loadPage(entry) }
  },
  head: ({ loaderData }) => (loaderData ? entryHead(loaderData.entry) : {}),
  component: Page,
  // Rendered inside the Outlet, like the prerendered /404 route (404.html), so hydration matches.
  notFoundComponent: NotFound,
})

function Page() {
  const { entry, page } = Route.useLoaderData()
  return <DocPage entry={entry} page={page} />
}
