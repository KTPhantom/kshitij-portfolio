'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '@/store/useStore'

const CHECKS = [
  ['Battery', 'On'],
  ['JFS', 'Start 2'],
  ['Engine', '62% rpm'],
  ['Avionics', 'Aligned'],
  ['HUD', 'Calibrated'],
  ['Canopy', 'Closed · locked'],
] as const

const STEP_MS = 230
const MIN_MS = STEP_MS * CHECKS.length + 350
const MAX_WAIT_MS = 6000

/**
 * Preflight check. Completes when BOTH the checklist has run AND the WebGL
 * scene has compiled — so the reveal never lands on a half-built frame.
 */
export const BootScreen = () => {
  const isBooted = useStore((s) => s.isBooted)
  const sceneReady = useStore((s) => s.sceneReady)
  const boot = useStore((s) => s.boot)
  const [step, setStep] = useState(0)
  const [minElapsed, setMinElapsed] = useState(false)

  useEffect(() => {
    const r = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const interval = setInterval(() => setStep((s) => Math.min(CHECKS.length, s + 1)), r ? 40 : STEP_MS)
    const min = setTimeout(() => setMinElapsed(true), r ? 300 : MIN_MS)
    const max = setTimeout(() => boot(), MAX_WAIT_MS)
    return () => {
      clearInterval(interval)
      clearTimeout(min)
      clearTimeout(max)
    }
  }, [boot])

  useEffect(() => {
    if (minElapsed && sceneReady && !isBooted) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const t = setTimeout(boot, reduced ? 0 : 280)
      return () => clearTimeout(t)
    }
  }, [minElapsed, sceneReady, isBooted, boot])

  const progress = (step / CHECKS.length) * (sceneReady ? 1 : 0.92)

  return (
    <AnimatePresence>
      {!isBooted && (
        <motion.div
          className="fixed inset-0 z-[100] bg-ink flex items-end"
          exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}
          style={{ clipPath: 'inset(0 0 0% 0)' }}
          role="status"
          aria-label="Loading"
        >
          <div className="shell pb-[clamp(2rem,8vh,5rem)] w-full">
            <div className="grid gap-10 md:grid-cols-[1fr_auto] items-end">
              <div>
                <p className="label text-mute mb-6">Preflight · Ground start</p>
                <ul className="readout text-sm md:text-base space-y-1.5 min-h-[13.5rem]">
                  {CHECKS.slice(0, step).map(([item, state], i) => (
                    <li key={item} className="flex gap-6">
                      <span className="w-6 text-mute">{String(i + 1).padStart(2, '0')}</span>
                      <span className="w-28 text-bone-dim uppercase">{item}</span>
                      <span className={i === step - 1 ? 'text-bone' : 'text-mute'}>{state}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="display text-[clamp(5rem,16vw,13rem)] leading-[0.8] text-bone tabular-nums">
                {String(Math.round(progress * 100)).padStart(3, '0')}
              </p>
            </div>
            <div className="mt-8 h-px w-full bg-line relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-300 ease-out"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="mt-3 flex justify-between label text-mute">
              <span>{sceneReady ? 'Systems nominal' : 'Compiling flight deck'}</span>
              <button onClick={boot} className="hover:text-bone transition-colors cursor-pointer py-2 -my-2">
                Skip ↵
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
