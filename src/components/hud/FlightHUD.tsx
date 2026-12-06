'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { portfolio, SECTIONS } from '@/data/portfolio'
import { scrollToSection } from '@/lib/scroll'
import { useStore } from '@/store/useStore'
import { flightState, HEADING_PER_SECTION } from '@/components/scenes/flightState'
import { SoundToggle } from './SoundToggle'
import { CommandButton } from './CommandPanel'

const PX_PER_DEG = 5
const TAPE_PAD = 60 // degrees of tape before the first / after the last waypoint
const TAPE_DEG = (SECTIONS.length - 1) * HEADING_PER_SECTION + TAPE_PAD * 2

/** Subscribe to flightState at frame rate without re-rendering React */
function useFlightLoop(fn: () => void) {
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })
  useEffect(() => {
    let raf = 0
    const loop = () => {
      fnRef.current()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
}

/* ------------------------------------------------------------------ */
/* Heading tape — the primary navigation on desktop                     */
/* ------------------------------------------------------------------ */

const HeadingTape = ({ active }: { active: number }) => {
  const strip = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const shown = useRef(0)

  useFlightLoop(() => {
    // Ease the tape so it glides even when the heading snaps
    shown.current += (flightState.heading - shown.current) * 0.12
    const x = -(shown.current + TAPE_PAD) * PX_PER_DEG
    if (strip.current) strip.current.style.transform = `translate3d(${x}px,0,0)`
    if (readout.current) readout.current.textContent = String(Math.round(shown.current) % 360).padStart(3, '0')
  })

  return (
    <nav aria-label="Sections" className="relative hidden lg:block w-[min(46vw,640px)] h-12">
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ maskImage: 'linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)' }}
      >
        <div
          ref={strip}
          className="absolute top-0 left-1/2 h-full will-change-transform"
          style={{ width: TAPE_DEG * PX_PER_DEG }}
        >
          {/* Ticks every 5°, taller every 10° */}
          <div
            className="absolute bottom-0 left-0 right-0 h-2"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, var(--color-line-strong) 0 1px, transparent 1px 25px)',
            }}
          />
          <div
            className="absolute bottom-0 left-0 right-0 h-3.5"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, var(--color-bone-dim) 0 1px, transparent 1px 50px)',
              opacity: 0.6,
            }}
          />
          {SECTIONS.slice(1).map((s, i) => {
            const x = ((i + 1) * HEADING_PER_SECTION + TAPE_PAD) * PX_PER_DEG
            const isActive = active === i + 1
            return (
              <button
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                className="label absolute top-1 -translate-x-1/2 px-2 py-1.5 whitespace-nowrap cursor-pointer transition-colors duration-200 hover:text-bone"
                style={{ left: x, color: isActive ? 'var(--color-accent)' : 'var(--color-mute)' }}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="opacity-60 mr-1.5">{s.index}</span>
                {s.label}
              </button>
            )
          })}
        </div>
      </div>
      {/* Lubber line + heading readout */}
      <div className="absolute left-1/2 -translate-x-1/2 -bottom-6 flex flex-col items-center pointer-events-none">
        <span className="block w-px h-3 bg-accent" />
        <span className="label text-[10px] text-accent mt-1" aria-hidden="true">
          <span ref={readout}>000</span>°
        </span>
      </div>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Side tapes — altitude (scroll depth) and airspeed (scroll velocity)  */
/* ------------------------------------------------------------------ */

const Tape = ({ side }: { side: 'left' | 'right' }) => {
  const root = useRef<HTMLDivElement>(null)
  const ticks = useRef<HTMLDivElement>(null)
  const value = useRef<HTMLSpanElement>(null)
  const shown = useRef(0)

  useFlightLoop(() => {
    // Full instruments in the cockpit; once reading content, recede unless the
    // viewport leaves room outside the 88rem content column
    if (root.current) {
      const roomy = window.innerWidth >= 1680
      const t = Math.min(1, Math.max(0, (flightState.heroProgress - 0.6) / 0.35))
      root.current.style.opacity = roomy ? '1' : String(1 - t * t * (3 - 2 * t))
    }
    const target =
      side === 'left'
        ? 31000 + flightState.progress * 6000
        : 420 + Math.min(260, Math.abs(flightState.velocity) * 9)
    shown.current += (target - shown.current) * 0.15
    const offset = (shown.current / (side === 'left' ? 100 : 10)) * 8
    if (ticks.current) ticks.current.style.backgroundPositionY = `${offset}px`
    if (value.current)
      value.current.textContent =
        side === 'left' ? (Math.round(shown.current / 10) * 10).toLocaleString('en-US') : String(Math.round(shown.current))
  })

  return (
    <div
      ref={root}
      className={`fixed top-1/2 -translate-y-1/2 z-40 hidden xl:flex items-center gap-2 pointer-events-none ${
        side === 'left' ? 'left-6' : 'right-6 flex-row-reverse'
      }`}
      aria-hidden="true"
    >
      <div
        ref={ticks}
        className="w-3 h-[34vh]"
        style={{
          backgroundImage: 'repeating-linear-gradient(180deg, var(--color-line-strong) 0 1px, transparent 1px 8px)',
          maskImage: 'linear-gradient(180deg, transparent, #000 25%, #000 75%, transparent)',
        }}
      />
      <div className={`flex flex-col ${side === 'left' ? 'items-start' : 'items-end'}`}>
        <span className="readout text-xs text-bone border border-line-strong px-2 py-1 min-w-16 text-center">
          <span ref={value}>0</span>
        </span>
        <span className="label text-[10px] text-mute mt-1.5">{side === 'left' ? 'ALT FT' : 'KTS'}</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Bottom status strip                                                  */
/* ------------------------------------------------------------------ */

const LocalTime = () => {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })
    const update = () => setTime(fmt.format(new Date()))
    update()
    const id = setInterval(update, 20_000)
    return () => clearInterval(id)
  }, [])
  return <span suppressHydrationWarning>{time} IST</span>
}

const StatusStrip = ({ active }: { active: number }) => {
  const bar = useRef<HTMLSpanElement>(null)
  useFlightLoop(() => {
    if (bar.current) bar.current.style.transform = `scaleX(${flightState.progress})`
  })
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none hidden md:block" aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/80 to-transparent" />
      <div className="relative shell flex items-end justify-between pb-5 label text-mute">
        <span>
          Bhopal, IN · 23.08°N 76.85°E · <LocalTime />
        </span>
        <span className="flex items-center gap-4">
          <span className="relative block w-24 h-px bg-line">
            <span ref={bar} className="absolute inset-0 bg-accent origin-left" style={{ transform: 'scaleX(0)' }} />
          </span>
          <span className="text-bone-dim">
            WP {String(active).padStart(2, '0')} / {String(SECTIONS.length - 1).padStart(2, '0')}
          </span>
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile menu                                                          */
/* ------------------------------------------------------------------ */

const MobileMenu = ({ open, onClose, active }: { open: boolean; onClose: () => void; active: number }) => {
  const first = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    first.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-[60] bg-ink/97 backdrop-blur-sm lg:hidden flex flex-col"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ duration: 0.28 }}
        >
          <div className="shell pt-[calc(var(--topbar-h)+2rem)] flex-1 flex flex-col">
            <ul className="flex flex-col">
              {SECTIONS.slice(1).map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="border-b border-line"
                >
                  <button
                    ref={i === 0 ? first : undefined}
                    onClick={() => {
                      onClose()
                      scrollToSection(s.id)
                    }}
                    className="w-full flex items-baseline gap-4 py-4 text-left cursor-pointer"
                  >
                    <span className="label text-mute w-6">{s.index}</span>
                    <span className={`display text-5xl ${active === i + 1 ? 'text-accent' : 'text-bone'}`}>{s.label}</span>
                  </button>
                </motion.li>
              ))}
            </ul>
            <div className="mt-auto pb-10 pt-8 flex flex-col gap-2 label text-bone-dim">
              <a href={`mailto:${portfolio.pilot.contact.email}`} className="py-2">
                {portfolio.pilot.contact.email}
              </a>
              <a href="/resume-Kshitij.pdf" target="_blank" rel="noopener noreferrer" className="py-2 text-accent">
                Résumé (PDF) ↗
              </a>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/* HUD frame                                                            */
/* ------------------------------------------------------------------ */

export const FlightHUD = () => {
  const isBooted = useStore((s) => s.isBooted)
  const [active, setActive] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const activeRef = useRef(0)

  useFlightLoop(() => {
    const next = Math.min(SECTIONS.length - 1, Math.floor(flightState.section + 0.12))
    if (next !== activeRef.current) {
      activeRef.current = next
      setActive(next)
    }
  })

  return (
    <>
      <motion.header
        className="fixed top-0 inset-x-0 z-[70]"
        initial={{ opacity: 0, y: -12 }}
        animate={isBooted ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.5, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Scrim keeps the instrument bar legible over body copy */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[calc(var(--topbar-h)+2.5rem)] pointer-events-none bg-gradient-to-b from-ink/85 via-ink/50 to-transparent"
        />
        <div className="relative shell h-[var(--topbar-h)] flex items-center justify-between gap-6">
          <button
            onClick={() => scrollToSection('hero')}
            className="flex items-center gap-3 cursor-pointer group py-2"
            aria-label="Back to top"
          >
            <span className="display text-2xl leading-none text-bone group-hover:text-accent transition-colors">KT</span>
            <span className="label text-mute hidden sm:inline">/ {portfolio.pilot.callsign}</span>
          </button>

          <HeadingTape active={active} />

          <div className="flex items-center gap-2">
            <CommandButton />
            <SoundToggle />
            <a
              href="/resume-Kshitij.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="label text-bone-dim hover:text-accent transition-colors hidden sm:inline-block py-3 px-2"
            >
              Résumé ↗
            </a>
            <button
              className="lg:hidden label text-bone py-3 px-2 cursor-pointer min-w-11"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </motion.header>

      {isBooted && (
        <>
          <Tape side="left" />
          <Tape side="right" />
          <StatusStrip active={active} />
        </>
      )}

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} active={active} />
    </>
  )
}
