import { createRootRoute, HeadContent, Outlet, Scripts, useLocation } from '@tanstack/react-router'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { FrameworkProvider } from '@/lib/framework'
import { QueryProvider } from '@/lib/providers/QueryProvider'
import { KEYWORDS } from '@/lib/keywords'
import {
  AUTHOR_EMAIL,
  AUTHOR_NAME,
  GITHUB_PROFILE_URL,
  LINKEDIN_URL,
  SITE_NAME,
  SITE_URL,
} from '@/site.config'
import { withBase } from '@/lib/content'
import { DEFAULT_DESCRIPTION } from '@/lib/jsonld'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: SITE_NAME },
      { name: 'description', content: DEFAULT_DESCRIPTION },
      { name: 'theme-color', content: '#09090b' },
      { name: 'msapplication-TileColor', content: '#f05a12' },
      { name: 'author', content: AUTHOR_NAME },
      { name: 'creator', content: AUTHOR_NAME },
      { name: 'publisher', content: AUTHOR_NAME },
      { name: 'keywords', content: KEYWORDS },
      { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1' },
      { name: 'googlebot', content: 'index, follow' },
      { name: 'application-name', content: SITE_NAME },
      { property: 'og:site_name', content: `${SITE_NAME} by ${AUTHOR_NAME}` },
      { property: 'og:locale', content: 'en_US' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'google-site-verification', content: 'WS1yizmm8hIogpaEDEMBMNdoZvxMUEb8-CK_3q2VE60' },
      { name: 'google-site-verification', content: 'uGzeLsMfB28AHW075dvVb6JBIJt632t1AQYgSdBhT0I' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/jpeg', href: withBase('/images/logo.jpg') },
      { rel: 'apple-touch-icon', href: withBase('/images/logo.jpg') },
      { rel: 'author', href: `${SITE_URL}/author` },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${SITE_NAME} blog`,
        href: `${SITE_URL}/feed.xml`,
      },
      { rel: 'me', href: GITHUB_PROFILE_URL },
      { rel: 'me', href: LINKEDIN_URL },
      { rel: 'me', href: `mailto:${AUTHOR_EMAIL}` },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Cal+Sans&display=swap',
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryProvider>
          <FrameworkProvider>
            <Header />
            <Outlet />
            {!isHome && <Footer />}
          </FrameworkProvider>
        </QueryProvider>
        <Scripts />
      </body>
    </html>
  )
}
