import { useEffect, useState } from 'react'

/** False during SSR and the hydration render, so status text matches the prerendered HTML. */
export function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}
