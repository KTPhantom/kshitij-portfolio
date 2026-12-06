'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { portfolio } from '@/data/portfolio'
import { scrollToSection } from '@/lib/scroll'
import { useStore } from '@/store/useStore'
import { RevealText } from '@/components/ui/Reveal'

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * Pinned hero. The section is 200svh tall; its inner frame sticks for one
 * viewport while the 3D camera climbs out of the cockpit (driven by the
 * same scroll run via flightState.heroProgress).
 */
export const HeroSection = () => {
  const ref = useRef<HTMLElement>(null)
  const isBooted = useStore((s) => s.isBooted)
  const { pilot } = portfolio
  const [first, last] = pilot.name.toUpperCase().split(' ')

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const textY = useTransform(scrollYProgress, [0, 0.6], ['0%', '-18%'])
  const textOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0])
  const hintOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0])

  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: isBooted ? { opacity: 1, y: 0 } : undefined,
    transition: { delay, duration: 0.9, ease: EASE },
  })

  return (
    <section ref={ref} id="hero" className="relative h-[200svh]" aria-label="Introduction">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div
          className="shell relative h-full pt-[calc(var(--topbar-h)+6vh)] pointer-events-none [text-shadow:0_1px_24px_rgb(8_9_11/0.45)]"
          style={{ y: textY, opacity: textOpacity }}
        >
          <motion.p className="label text-bone-dim mb-5" {...fade(0.15)}>
            <span className="text-accent">WP 00</span>
            <span className="mx-3 opacity-50">/</span>
            {pilot.role}
          </motion.p>

          <h1 className="display text-bone text-[clamp(4.6rem,15.5vw,16rem)]" aria-label={pilot.name}>
            <RevealText as="span" text={first} trigger={isBooted} delay={0.2} className="block" />
            <RevealText as="span" text={last} trigger={isBooted} delay={0.32} className="block display-thin" />
          </h1>

          {/* Side column from 640px: stacking below the name would run into the MFDs */}
          <div className="mt-6 sm:mt-0 sm:absolute sm:right-[var(--gutter)] sm:top-[calc(var(--topbar-h)+9vh)] sm:w-[min(30rem,34vw)]">
            <motion.p className="text-lg md:text-xl leading-snug text-bone max-w-[34ch]" {...fade(0.55)}>
              {pilot.tagline}
            </motion.p>
            {/* Repeated in the dossier; dropped on phones to keep the sky clear of the panel */}
            <motion.p className="hidden sm:block mt-4 text-bone/75 max-w-[40ch]" {...fade(0.65)}>
              Callsign <span className="text-bone">{pilot.callsign}</span>. {pilot.education.degree} at{' '}
              {pilot.education.short}. {pilot.status}.
            </motion.p>
            <motion.div className="mt-6 sm:mt-8 flex flex-wrap gap-2 sm:gap-3 pointer-events-auto" {...fade(0.8)}>
              <button className="btn btn-primary" onClick={() => scrollToSection('missions')}>
                View missions <span aria-hidden="true">→</span>
              </button>
              <button className="btn text-bone" onClick={() => scrollToSection('comms')}>
                <span className="sm:hidden">Contact</span>
                <span className="hidden sm:inline">Open a channel</span>
              </button>
            </motion.div>

            {/* Instruction — sits in the sky column, clear of every 3D display */}
            {/* Hidden on tablets, where the narrow side column pushes it onto the right MFD */}
            <motion.div className="mt-6 sm:mt-8 flex sm:hidden lg:flex items-center gap-4" style={{ opacity: hintOpacity }}>
              <motion.span
                className="block w-px h-9 bg-gradient-to-b from-accent to-transparent origin-top"
                initial={{ scaleY: 0 }}
                animate={isBooted ? { scaleY: [0, 1, 1], opacity: [1, 1, 0] } : undefined}
                transition={{ delay: 1.4, duration: 1.8, repeat: Infinity, repeatDelay: 0.4, ease: 'easeInOut' }}
              />
              <motion.span className="label text-bone/70 leading-[1.9]" {...fade(1.1)}>
                Scroll to take off
                <span className="hidden lg:block text-bone/50">or click a display to fly there</span>
              </motion.span>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
