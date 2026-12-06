'use client'

import { ReactLenis, type LenisRef } from 'lenis/react'
import { useEffect, useRef } from 'react'
import { setLenis } from '@/lib/scroll'
import { useStore } from '@/store/useStore'
import { REDUCED_MOTION, useMediaQuery } from '@/lib/useMediaQuery'

/**
 * Global Lenis smooth scroll. Disabled entirely under reduced motion, where
 * native scrolling is the respectful default. Scroll is locked during boot.
 */
export const SmoothScroll = () => {
  const ref = useRef<LenisRef>(null)
  const isBooted = useStore((s) => s.isBooted)
  // Server/hydration pass assumes reduced motion, so Lenis mounts client-side only
  const enabled = !useMediaQuery(REDUCED_MOTION, true)

  useEffect(() => {
    const lenis = ref.current?.lenis ?? null
    setLenis(lenis)
    return () => setLenis(null)
  }, [enabled])

  useEffect(() => {
    const lenis = ref.current?.lenis
    document.documentElement.style.overflow = isBooted ? '' : 'hidden'
    if (!lenis) return
    if (isBooted) lenis.start()
    else lenis.stop()
  }, [isBooted, enabled])

  if (!enabled) return null
  return <ReactLenis root ref={ref} options={{ lerp: 0.095, wheelMultiplier: 0.9, anchors: true }} />
}
