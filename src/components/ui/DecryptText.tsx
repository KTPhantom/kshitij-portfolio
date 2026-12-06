'use client'

import { useEffect, useRef } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

const GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'
const FRAME_MS = 32
const LEAD = 5 // frames of pure noise before the first character settles

/**
 * Avionics-style resolve: characters cycle through glyphs and lock in left to
 * right, like a display coming online. Mono labels only, so width never jumps.
 * Screen readers get the real text; the animated copy is hidden from them.
 */
export const DecryptText = ({ text, className = '' }: { text: string; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || !inView || reduced) return
    const chars = [...text]
    let frame = 0
    const id = setInterval(() => {
      frame++
      const settled = frame - LEAD
      el.textContent = chars
        .map((c, i) => (i < settled || !/[a-z0-9]/i.test(c) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join('')
      if (settled >= chars.length) clearInterval(id)
    }, FRAME_MS)
    return () => {
      clearInterval(id)
      el.textContent = text
    }
  }, [inView, reduced, text])

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </span>
  )
}
