import { DevtoolsDemo } from './DevtoolsDemo'
import { HomeIntro } from './HomeIntro'
import { HomePackagesLink } from './HomePackagesLink'
import { InstallTabs } from './InstallTabs'
import { LiveQueryDemo } from './LiveQueryDemo'
import { NextSsrDemo } from './NextSsrDemo'
import { NpmDownloadBadges } from './NpmDownloadBadges'
import { NpmPackages } from './NpmPackages'
import { PackagesFeatured } from './PackagesFeatured'
import { RealtimeDemo } from './RealtimeDemo'
import { ReactQueryDemo } from './ReactQueryDemo'
import { SseDemo } from './SseDemo'
import { SseResumeDemo } from './SseResumeDemo'
import { StatusPlayground } from './StatusPlayground'
import { UploadDemo } from './UploadDemo'
import { UseSseDemo } from './UseSseDemo'

// Demo components embedded in markdown (`<ReactQueryDemo />`). The HTML parser lower-cases tag names
// and hast turns kebab attributes (`package-name`) into camelCase props.
export const demoComponents = {
  devtoolsdemo: DevtoolsDemo,
  homeintro: HomeIntro,
  homepackageslink: HomePackagesLink,
  installtabs: InstallTabs,
  livequerydemo: LiveQueryDemo,
  nextssrdemo: NextSsrDemo,
  npmdownloadbadges: NpmDownloadBadges,
  npmpackages: NpmPackages,
  packagesfeatured: PackagesFeatured,
  realtimedemo: RealtimeDemo,
  reactquerydemo: ReactQueryDemo,
  ssedemo: SseDemo,
  sseresumedemo: SseResumeDemo,
  statusplayground: StatusPlayground,
  uploaddemo: UploadDemo,
  usessedemo: UseSseDemo,
}
