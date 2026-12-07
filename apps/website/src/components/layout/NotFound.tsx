import { BASE } from '@/site.config'

export function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-6 py-32 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">404</p>
      <h1 className="mt-3 text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        This page doesn't exist or has moved. Search with ⌘K, or start from the docs.
      </p>
      <a className="mt-6 inline-block text-primary underline" href={`${BASE}/docs`}>
        Go to the docs
      </a>
    </main>
  )
}
