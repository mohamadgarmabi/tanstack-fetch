import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { useState, type ReactNode } from 'react'
import { GC_TIME, PERSIST_MAX_AGE, STALE_TIME } from '../queries/gc-time'

const PERSIST_KEY = 'tanstack-fetch-docs:query-cache'
/** Bump when a persisted query's data shape changes, so old caches are thrown away. */
const PERSIST_BUSTER = 'v1'

let browserQueryClient: QueryClient | undefined

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME,
        gcTime: GC_TIME,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: 1,
        throwOnError: false,
      },
      mutations: {
        retry: 0,
        throwOnError: false,
      },
    },
  })
}

function getQueryClient() {
  if (typeof window === 'undefined') return makeQueryClient()
  browserQueryClient ??= makeQueryClient()
  return browserQueryClient
}

/**
 * The prerendered HTML has no live stats: queries run in the browser only when a component
 * that shows them mounts. Results are persisted to localStorage, so a return visit shows the
 * cached numbers at once and refetches only when they are older than STALE_TIME.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient)
  const [persister] = useState(() =>
    typeof window === 'undefined'
      ? undefined
      : createSyncStoragePersister({ storage: window.localStorage, key: PERSIST_KEY }),
  )

  if (!persister) return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PERSIST_MAX_AGE,
        buster: PERSIST_BUSTER,
        // Persist only the live stats; demo queries stay in memory.
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.state.status === 'success' &&
            ['npm', 'github'].includes(String(query.queryKey[0])),
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  )
}
