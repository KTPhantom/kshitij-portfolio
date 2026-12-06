import type Lenis from 'lenis'
import { cockpitAudio } from './cockpitAudio'

let lenis: Lenis | null = null

/** Registered by <SmoothScroll>; null when reduced motion disables Lenis */
export function setLenis(instance: Lenis | null) {
  lenis = instance
}

/** Fly to a section. Works from DOM handlers and from inside the R3F scene. */
export function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  cockpitAudio.click()
  if (lenis) {
    lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
  } else {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }
  // Move focus for keyboard and screen-reader users without a second jump
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}
