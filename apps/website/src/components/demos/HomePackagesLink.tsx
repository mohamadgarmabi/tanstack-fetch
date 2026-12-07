import { withBase } from '@/lib/content'

export function HomePackagesLink() {
  return (
    <p className="home-packages-link">
      <a href={withBase('/packages')}>All npm packages by Mohammad Garmabi →</a>
    </p>
  )
}
