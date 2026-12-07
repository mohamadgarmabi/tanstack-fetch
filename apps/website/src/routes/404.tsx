import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { NotFound } from '@/components/layout/NotFound'

declare global {
  interface Window {
    /** Set by the inline script postbuild adds to 404.html: the URL the visitor asked for. */
    __notFoundUrl?: string
  }
}

/**
 * Prerendered with status 200 so the build can write it; postbuild moves it to 404.html, which
 * GitHub Pages serves for unknown URLs. An inline script in that file switches the address to
 * /404 before the app boots, so the router hydrates the exact route that was prerendered; once
 * hydrated, the visitor's original address is put back.
 */
export const Route = createFileRoute('/404')({
  head: () => ({
    meta: [{ title: 'Page not found | tanstack-fetch' }, { name: 'robots', content: 'noindex' }],
  }),
  component: NotFoundPage,
})

function NotFoundPage() {
  useEffect(() => {
    const original = window.__notFoundUrl
    if (!original) return
    delete window.__notFoundUrl
    window.history.replaceState(window.history.state, '', original)
  }, [])
  return <NotFound />
}
