import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Tiny cached data hook. Every key is fetched once and shared; call `invalidate()`
 * after a mutation to refetch whatever is mounted.
 */
type Entry = { promise?: Promise<unknown>; data?: unknown; error?: unknown }
const cache = new Map<string, Entry>()
let version = 0
const listeners = new Set<() => void>()

export function invalidate(prefix = '') {
  for (const key of [...cache.keys()]) if (key.startsWith(prefix)) cache.delete(key)
  version++
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData<T>(key: string | null, fetcher: () => Promise<T>) {
  const v = useSyncExternalStore(subscribe, () => version)
  const [, force] = useState(0)
  const rerender = useCallback(() => force((n) => n + 1), [])

  const entry = key ? cache.get(key) : undefined

  useEffect(() => {
    if (!key) return
    let e = cache.get(key)
    if (!e) {
      e = {}
      cache.set(key, e)
    }
    if (!e.promise) {
      const current = e
      current.promise = fetcher().then(
        (d) => {
          current.data = d
          rerender()
        },
        (err) => {
          current.error = err
          console.error(err)
          rerender()
        },
      )
    }
    // fetcher identity changes every render; key is the cache identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, v, rerender])

  return {
    data: entry?.data as T | undefined,
    error: entry?.error as Error | undefined,
    loading: !!key && entry?.data === undefined && entry?.error === undefined,
  }
}
