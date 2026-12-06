'use client'

import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

/**
 * Opening curtain for a case file: a graphite panel carrying the mission code
 * lifts away like a hangar door. Skipped entirely under reduced motion.
 */
export const CaseShutter = ({ code, title }: { code: string; title: string }) => {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-0 z-[90] bg-ink flex items-end pointer-events-none"
      initial={{ clipPath: 'inset(0 0 0% 0)' }}
      animate={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ delay: 0.32, duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="shell pb-[clamp(2rem,8vh,5rem)] w-full flex items-end justify-between gap-6">
        <span className="display text-[clamp(4rem,14vw,12rem)] leading-[0.8] text-bone">{code}</span>
        <span className="label text-mute pb-2 max-w-[28ch] text-right hidden sm:block">Case file · {title}</span>
      </div>
    </motion.div>
  )
}

/**
 * Reading line beside the debrief: an accent rule fills as the list scrolls
 * past the reading line, so the visitor always knows how far through they are.
 */
export const TraceLine = () => {
  const track = useRef<HTMLSpanElement>(null)
  const fill = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0
    const update = () => {
      const host = track.current?.parentElement
      if (host && fill.current) {
        const r = host.getBoundingClientRect()
        const line = window.innerHeight * 0.6
        const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)))
        fill.current.style.transform = `scaleY(${p})`
      }
      raf = requestAnimationFrame(update)
    }
    raf = requestAnimationFrame(update)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <span ref={track} aria-hidden="true" className="hidden lg:block absolute -left-8 top-0 bottom-0 w-px bg-line">
      <span ref={fill} className="absolute inset-0 bg-accent origin-top" style={{ transform: 'scaleY(0)' }} />
    </span>
  )
}
