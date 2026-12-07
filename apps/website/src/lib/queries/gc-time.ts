const MINUTE = 60 * 1000

/** Live stats (npm, GitHub) are refetched when older than this, and only while a component shows them. */
export const STALE_TIME = 15 * MINUTE

/** How long a persisted cache entry survives in localStorage. */
export const PERSIST_MAX_AGE = 24 * 60 * MINUTE

/**
 * gcTime must be at least the persist maxAge, or entries are dropped before they are saved.
 * On the server (prerender) a finite gcTime schedules a timer that keeps the Node process alive
 * after the build; Infinity schedules none.
 */
export const GC_TIME = typeof window === 'undefined' ? Infinity : PERSIST_MAX_AGE
