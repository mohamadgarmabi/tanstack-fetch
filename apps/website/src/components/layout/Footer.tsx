import { withBase } from '@/lib/content'
import { AUTHOR_NAME } from '@/site.config'

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border py-10 text-center text-sm text-muted-foreground">
      <p>
        MIT Licensed · Created by{' '}
        <a
          href={withBase('/author')}
          className="text-foreground underline-offset-4 hover:underline"
        >
          {AUTHOR_NAME}
        </a>{' '}
        · Not an official TanStack package
      </p>
      <p className="mt-1">
        Copyright © {new Date().getFullYear()} {AUTHOR_NAME}
      </p>
    </footer>
  )
}
