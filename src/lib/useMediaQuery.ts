'use client'

import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/**
 * Subscribe to a media query without a setState-in-effect round trip.
 * `serverValue` is what SSR and the hydration pass see.
 */
export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => serverValue
  )
}

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/** True only after hydration — for values that need `window`/`document` */
export const useIsClient = () => useSyncExternalStore(noop, () => true, () => false)
