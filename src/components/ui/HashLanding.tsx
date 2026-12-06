'use client'

import { useEffect } from 'react'
import { SECTIONS } from '@/data/portfolio'
import { scrollToSection } from '@/lib/scroll'
import { useStore } from '@/store/useStore'

/**
 * Honour links like /#missions (from case pages). The preflight screen locks
 * scrolling, so the browser's own hash jump is lost — fly there once booted.
 */
export const HashLanding = () => {
  const isBooted = useStore((s) => s.isBooted)

  useEffect(() => {
    if (!isBooted) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!SECTIONS.some((s) => s.id === id)) return
    // Two frames: let Lenis register and the sections measure first
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => scrollToSection(id))
    })
    return () => cancelAnimationFrame(raf)
  }, [isBooted])

  return null
}
