'use client'

import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import { animate, motion, useInView, useReducedMotion } from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1] as const

/** Fade-and-rise when scrolled into view. One orchestrated entrance per block. */
export const Reveal = ({
  children,
  delay = 0,
  className = '',
  as = 'div',
}: {
  children: ReactNode
  delay?: number
  className?: string
  as?: 'div' | 'li' | 'p' | 'section' | 'article'
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const reduced = useReducedMotion()
  const MotionTag = motion[as] as typeof motion.div
  return (
    <MotionTag
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: reduced ? 0 : 28 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: reduced ? 0.2 : 0.9, delay, ease: EASE }}
    >
      {children}
    </MotionTag>
  )
}

/**
 * Masked word-by-word headline reveal. Words slide up from behind a clip,
 * staggered 45ms — the type itself does the animating, not a container.
 */
export const RevealText = ({
  text,
  as: Tag = 'h2',
  className = '',
  delay = 0,
  trigger,
  id,
}: {
  id?: string
  text: string
  as?: ElementType
  className?: string
  delay?: number
  /** Controlled trigger; when omitted, reveals on scroll into view */
  trigger?: boolean
}) => {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const reduced = useReducedMotion()
  const show = trigger ?? inView
  const words = text.split(' ')

  return (
    <Tag ref={ref} id={id} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} aria-hidden="true" className="inline-block overflow-hidden align-top pb-[0.06em] -mb-[0.06em]">
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: reduced ? 0 : '105%', opacity: reduced ? 0 : 1 }}
            animate={show ? { y: '0%', opacity: 1 } : undefined}
            transition={{ duration: reduced ? 0.2 : 1, delay: delay + i * 0.045, ease: EASE }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  )
}

/** Animated numeric readout — counts the numeric part, keeps prefix/suffix */
export const CountUp = ({ value, className = '' }: { value: string; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  const match = value.match(/^([^\d]*)([\d,.]+)(.*)$/)
  const [animated, setAnimated] = useState<string | null>(null)

  useEffect(() => {
    if (!inView || !match || reduced) return
    const [, pre, num, post] = match
    const target = parseFloat(num.replace(/,/g, ''))
    const decimals = num.includes('.') ? num.split('.')[1].length : 0
    const useComma = num.includes(',')
    const controls = animate(0, target, {
      duration: 1.4,
      ease: EASE,
      onUpdate: (v) => {
        const n = decimals ? v.toFixed(decimals) : Math.round(v).toString()
        setAnimated(`${pre}${useComma ? Number(n).toLocaleString('en-US') : n}${post}`)
      },
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value, reduced])

  const display = !match || reduced ? value : (animated ?? `${match[1]}0${match[3]}`)

  // Screen readers and crawlers get the real figure; the ticking copy is visual only
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">{display}</span>
    </span>
  )
}
