import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from '@tanstack/react-router'

export type DocsFramework =
  | 'all'
  | 'core'
  | 'tanstack-start'
  | 'react'
  | 'nextjs'
  | 'remix'
  | 'vue'
  | 'nuxt'
  | 'solid'
  | 'solid-start'
  | 'angular'
  | 'svelte'
  | 'sveltekit'

const STORAGE_KEY = 'tf-docs-framework'

export const FRAMEWORK_OPTIONS: { id: DocsFramework; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'core', label: 'Core' },
  { id: 'tanstack-start', label: 'TanStack Start' },
  { id: 'react', label: 'React' },
  { id: 'nextjs', label: 'Next.js' },
  { id: 'remix', label: 'Remix' },
  { id: 'vue', label: 'Vue / Nuxt' },
  { id: 'nuxt', label: 'Nuxt' },
  { id: 'solid', label: 'Solid' },
  { id: 'solid-start', label: 'SolidStart' },
  { id: 'angular', label: 'Angular' },
  { id: 'svelte', label: 'Svelte' },
  { id: 'sveltekit', label: 'SvelteKit' },
]

/** Sidebar / nav link → frameworks that may see it. `core` = always when not All-only-hide. */
const LINK_FRAMEWORKS: Record<string, DocsFramework[]> = {
  '/guide/react': ['react', 'nextjs', 'tanstack-start', 'remix'],
  '/api/react': ['react', 'nextjs', 'tanstack-start', 'remix'],
  '/examples/react': ['react', 'nextjs', 'tanstack-start', 'remix'],
  '/guide/vue': ['vue', 'nuxt'],
  '/api/vue': ['vue', 'nuxt'],
  '/examples/nuxt-ssr': ['vue', 'nuxt'],
  '/guide/solid': ['solid', 'solid-start'],
  '/guide/angular': ['angular'],
  '/guide/svelte': ['svelte', 'sveltekit'],
  '/guide/ssr': ['react', 'nextjs', 'vue', 'nuxt', 'tanstack-start', 'remix', 'solid-start'],
  '/examples/next-ssr': ['react', 'nextjs'],
}

const HUB_PATH: Partial<Record<DocsFramework, string>> = {
  react: '/guide/react',
  nextjs: '/guide/ssr',
  vue: '/guide/vue',
  nuxt: '/guide/vue',
  solid: '/guide/solid',
  'solid-start': '/guide/solid',
  angular: '/guide/angular',
  svelte: '/guide/svelte',
  sveltekit: '/guide/svelte',
  'tanstack-start': '/guide/tanstack-query',
  remix: '/recipes/trpc',
}

const OTHER_HUBS = ['/guide/react', '/guide/vue', '/guide/solid', '/guide/angular', '/guide/svelte']

const isDocsFramework = (value: string): value is DocsFramework =>
  FRAMEWORK_OPTIONS.some((item) => item.id === value)

export const matchesSelection = (sectionFw: string, selected: DocsFramework) => {
  if (selected === 'all') return true
  // Shared foundation stays visible with every stack.
  if (sectionFw === 'core') return true
  if (selected === 'core') return sectionFw === 'core'
  if (selected === 'vue' && (sectionFw === 'vue' || sectionFw === 'nuxt')) return true
  if (selected === 'nuxt' && (sectionFw === 'nuxt' || sectionFw === 'vue')) return true
  if (selected === 'svelte' && (sectionFw === 'svelte' || sectionFw === 'sveltekit')) return true
  if (selected === 'sveltekit' && (sectionFw === 'sveltekit' || sectionFw === 'svelte')) {
    return true
  }
  if (selected === 'nextjs' && (sectionFw === 'nextjs' || sectionFw === 'react')) return true
  if (selected === 'tanstack-start' && (sectionFw === 'tanstack-start' || sectionFw === 'react')) {
    return true
  }
  if (selected === 'solid-start' && (sectionFw === 'solid-start' || sectionFw === 'solid')) {
    return true
  }
  if (selected === 'remix' && (sectionFw === 'remix' || sectionFw === 'react')) return true
  if (
    selected === 'react' &&
    (sectionFw === 'react' ||
      sectionFw === 'tanstack-start' ||
      sectionFw === 'remix' ||
      sectionFw === 'nextjs')
  ) {
    return true
  }
  if (selected === 'solid' && (sectionFw === 'solid' || sectionFw === 'solid-start')) return true
  return sectionFw === selected
}

/** Route path (no base) → visible for the selected framework. */
export const linkMatches = (pathname: string, selected: DocsFramework) => {
  if (selected === 'all') return true
  const path = pathname || '/'
  const rules = Object.entries(LINK_FRAMEWORKS).find(
    ([prefix]) => path === prefix || path.startsWith(`${prefix}/`),
  )
  if (!rules) return true
  return rules[1].some((id) => matchesSelection(id, selected))
}

interface FrameworkState {
  framework: DocsFramework
  setFramework: (next: DocsFramework) => void
}

const FrameworkContext = createContext<FrameworkState>({ framework: 'all', setFramework: () => {} })

export const FrameworkProvider = ({ children }: { children: ReactNode }) => {
  const [framework, setValue] = useState<DocsFramework>('all')
  const navigate = useNavigate()

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && isDocsFramework(stored)) setValue(stored)
  }, [])

  const setFramework = useCallback(
    (next: DocsFramework) => {
      setValue(next)
      localStorage.setItem(STORAGE_KEY, next)
      if (next === 'all' || next === 'core') return
      const path = window.location.pathname
        .replace(import.meta.env.BASE_URL.replace(/\/$/, ''), '')
        .replace(/\/$/, '')
      const toPath = (to: string) => void navigate({ to })
      if (path === '/api/react' && (next === 'vue' || next === 'nuxt')) return toPath('/api/vue')
      if (path === '/api/vue' && ['react', 'nextjs', 'tanstack-start', 'remix'].includes(next))
        return toPath('/api/react')
      if (OTHER_HUBS.includes(path) && HUB_PATH[next] && HUB_PATH[next] !== path)
        toPath(HUB_PATH[next]!)
    },
    [navigate],
  )

  const value = useMemo(() => ({ framework, setFramework }), [framework, setFramework])
  return <FrameworkContext.Provider value={value}>{children}</FrameworkContext.Provider>
}

export const useFramework = () => useContext(FrameworkContext)
