import { useQuery } from '@tanstack/react-query'
import snapshotJson from '../../../data/npm-packages.json'
import { queryKeys } from './keys'
import { useMounted } from './use-mounted'

export type NpmPackageRow = {
  name: string
  version: string
  daily?: number
  weekly: number
  monthly: number
  total?: number
  description: string
}

export type NpmPackagesSnapshot = {
  updatedAt: string
  author: string
  npmUser: string
  packages: NpmPackageRow[]
  totals: {
    weekly: number
    monthly: number
  }
}

type DownloadsPoint = {
  downloads?: number
}

type RegistryMeta = {
  description?: string
  'dist-tags'?: {
    latest?: string
  }
  time?: {
    created?: string
  }
}

const compareSemver = (left: string, right: string) => {
  const leftParts = left.split('.').map((part) => Number(part) || 0)
  const rightParts = right.split('.').map((part) => Number(part) || 0)
  for (let index = 0; index < 3; index += 1) {
    const delta = (leftParts[index] ?? 0) - (rightParts[index] ?? 0)
    if (delta !== 0) return delta
  }
  return 0
}

const sumTotals = (packages: NpmPackageRow[]) => ({
  weekly: packages.reduce((sum, row) => sum + row.weekly, 0),
  monthly: packages.reduce((sum, row) => sum + row.monthly, 0),
})

const DAY = 24 * 60 * 60 * 1000

const formatDay = (date: Date) => date.toISOString().slice(0, 10)

const downloadsRange = (days: number) => {
  const end = new Date(Date.now() - DAY)
  const start = new Date(end.getTime() - (days - 1) * DAY)
  return `${formatDay(start)}:${formatDay(end)}`
}

const fetchTotalDownloads = async (name: string, createdAt: string) => {
  const end = Date.now() - DAY
  const chunk = 500 * DAY
  let total = 0
  for (let start = new Date(createdAt).getTime(); start <= end; start += chunk) {
    const stop = Math.min(start + chunk - DAY, end)
    const response = await fetch(
      `https://api.npmjs.org/downloads/point/${formatDay(new Date(start))}:${formatDay(new Date(stop))}/${name}`,
    )
    if (!response.ok) continue
    const point = (await response.json()) as DownloadsPoint
    total += point.downloads ?? 0
  }
  return total
}

const fetchPackageRow = async (pkg: NpmPackageRow): Promise<NpmPackageRow> => {
  const [daily, weekly, monthly, meta] = await Promise.all([
    fetch(`https://api.npmjs.org/downloads/point/${downloadsRange(1)}/${pkg.name}`).then((r) =>
      r.ok ? r.json() : { downloads: pkg.daily },
    ),
    fetch(`https://api.npmjs.org/downloads/point/${downloadsRange(7)}/${pkg.name}`).then((r) =>
      r.ok ? r.json() : { downloads: pkg.weekly },
    ),
    fetch(`https://api.npmjs.org/downloads/point/${downloadsRange(30)}/${pkg.name}`).then((r) =>
      r.ok ? r.json() : { downloads: pkg.monthly },
    ),
    fetch(`https://registry.npmjs.org/${pkg.name}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ])

  const registryLatest = meta?.['dist-tags']?.latest ?? pkg.version
  const version = compareSemver(pkg.version, registryLatest) > 0 ? pkg.version : registryLatest
  const createdAt = meta?.time?.created
  const total = createdAt
    ? await fetchTotalDownloads(pkg.name, createdAt).catch(() => pkg.total)
    : pkg.total

  return {
    name: pkg.name,
    version,
    daily: (daily as DownloadsPoint).downloads ?? pkg.daily,
    weekly: (weekly as DownloadsPoint).downloads ?? pkg.weekly,
    monthly: (monthly as DownloadsPoint).downloads ?? pkg.monthly,
    total,
    description: String(meta?.description ?? pkg.description).slice(0, 120),
  }
}

/**
 * Last committed snapshot: rendered into the prerendered HTML and shown until the browser
 * has live numbers. It is never fetched at build time; refresh it with `pnpm stats:refresh`.
 */
const snapshot = snapshotJson as NpmPackagesSnapshot

const snapshotRow = (name: string): NpmPackageRow =>
  snapshot.packages.find((row) => row.name === name) ?? {
    name,
    version: '0.0.0',
    weekly: 0,
    monthly: 0,
    total: 0,
    description: '',
  }

const fetchPackages = async (): Promise<NpmPackagesSnapshot> => {
  const results = await Promise.allSettled(snapshot.packages.map(fetchPackageRow))
  const packages = results.map((result, index) =>
    result.status === 'fulfilled' ? result.value : snapshot.packages[index],
  )
  return { ...snapshot, updatedAt: new Date().toISOString(), packages, totals: sumTotals(packages) }
}

/** Runs in the browser only, when a component that shows npm stats mounts. */
export function useNpmPackages() {
  const query = useQuery({
    queryKey: queryKeys.npm.packages(),
    queryFn: fetchPackages,
    placeholderData: snapshot,
  })
  const mounted = useMounted()
  return {
    data: query.data ?? snapshot,
    loading: mounted && query.isFetching,
    live: mounted && !query.isPlaceholderData && !query.isError,
    error: query.isError
      ? query.error instanceof Error
        ? query.error.message
        : 'Failed to refresh npm stats'
      : null,
    refresh: query.refetch,
  }
}

export function useNpmPackageStats(packageName: string) {
  const { data } = useQuery({
    queryKey: queryKeys.npm.package(packageName),
    queryFn: () => fetchPackageRow(snapshotRow(packageName)),
    placeholderData: () => snapshotRow(packageName),
  })
  return { pkg: data ?? snapshotRow(packageName) }
}

export function formatCount(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`
  return value.toLocaleString('en-US')
}

export function countBadgeUrl(label: string, value: number, color: string, style = '') {
  const escape = (text: string) => encodeURIComponent(text.replace(/-/g, '--').replace(/_/g, '__'))
  const query = style ? `?style=${style}` : ''
  return `https://img.shields.io/badge/${escape(label)}-${escape(formatCount(value))}-${color}${query}`
}

export function formatUpdatedAt(iso: string) {
  try {
    // Fixed timezone: the prerendered HTML and the browser must format the same text.
    const text = new Date(iso).toLocaleString('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    })
    return `${text} UTC`
  } catch {
    return iso
  }
}
