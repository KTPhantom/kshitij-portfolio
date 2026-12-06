'use client'

import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { SECTIONS } from '@/data/portfolio'
import { useStore } from '@/store/useStore'
import { FlightScene } from './FlightScene'
import { flightState, HEADING_PER_SECTION } from './flightState'
import { REDUCED_MOTION, useIsClient, useMediaQuery } from '@/lib/useMediaQuery'

/** Any failure inside the 3D layer degrades to the CSS sky — never a blank page */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('[FlightDeck] 3D layer disabled:', error)
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Persistent, page-wide 3D layer. A single fixed canvas lives behind all
 * content; this component also owns the DOM→flightState bridge (scroll,
 * section position, pointer) so the scene never touches the DOM.
 */
export const FlightDeck = () => {
  const dimRef = useRef<HTMLDivElement>(null)
  const isClient = useIsClient()
  const reducedMotion = useMediaQuery(REDUCED_MOTION)
  const coarse = useMediaQuery('(pointer: coarse)')
  const lowTier = useMediaQuery('(pointer: coarse), (max-width: 767px)')
  // Set once PerformanceMonitor reports sustained frame drops
  const [declined, setDeclined] = useState(false)
  const webglFailed = useStore((s) => s.webglFailed)
  const setWebglFailed = useStore((s) => s.setWebglFailed)

  const quality: 'high' | 'low' = lowTier || declined ? 'low' : 'high'
  const dpr = !isClient || declined ? 1 : Math.min(lowTier ? 1.25 : 1.5, window.devicePixelRatio || 1)
  // Pointer events come from <body> so the MFDs stay clickable beneath the DOM layer.
  // The Canvas mounts only on the client, once the device tier is known.
  const eventSource = isClient ? document.body : null

  useEffect(() => {
    flightState.touch = coarse
  }, [coarse])

  // Pointer → normalized head position
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      flightState.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      flightState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // Scroll → flight state. Section offsets are cached and refreshed on resize.
  useEffect(() => {
    let tops: number[] = []
    let heroRun = 1
    const measure = () => {
      tops = SECTIONS.map(({ id }) => {
        const el = document.getElementById(id)
        return el ? el.getBoundingClientRect().top + window.scrollY : 0
      })
      const hero = document.getElementById('hero')
      heroRun = Math.max(1, (hero?.offsetHeight ?? window.innerHeight) - window.innerHeight)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)

    let lastY = window.scrollY
    let raf = 0
    const tick = () => {
      const y = window.scrollY
      const vh = window.innerHeight
      const max = Math.max(1, document.documentElement.scrollHeight - vh)
      flightState.progress = THREE.MathUtils.clamp(y / max, 0, 1)
      flightState.heroProgress = THREE.MathUtils.clamp(y / heroRun, 0, 1)
      flightState.velocity = flightState.velocity * 0.85 + (y - lastY) * 0.15
      lastY = y

      // Continuous section index, measured at the reading line (40% down)
      const line = y + vh * 0.4
      let s = 0
      for (let i = 0; i < tops.length; i++) {
        const next = tops[i + 1] ?? Infinity
        if (line >= tops[i] && line < next) {
          s = i + (Number.isFinite(next) ? (line - tops[i]) / (next - tops[i]) : 0)
          break
        }
      }
      // Snap the heading per section with a short blend near boundaries
      const base = Math.floor(s)
      const frac = s - base
      const blended = base + THREE.MathUtils.smoothstep(frac, 0.82, 1)
      flightState.section = s
      flightState.heading = blended * HEADING_PER_SECTION

      // World dims under content, then opens back up for the night finale
      if (dimRef.current) {
        const under = THREE.MathUtils.smoothstep(flightState.heroProgress, 0.35, 1) * 0.62
        const finale = THREE.MathUtils.smoothstep(s, 5.55, 6.2) * 0.4
        dimRef.current.style.opacity = String(Math.max(0, under - finale))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      // Leaving the cockpit (e.g. for a case page): settle the sound to an idle hum
      flightState.velocity = 0
    }
  }, [])

  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      {webglFailed ? (
        <div className="absolute inset-0 sky-fallback" />
      ) : eventSource ? (
        <SceneBoundary onError={setWebglFailed}>
        <Canvas
          dpr={dpr}
          gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
          fallback={<div className="absolute inset-0 sky-fallback" />}
          onCreated={({ gl }) => {
            gl.setClearColor('#08090b')
            // GPU reset / out of VRAM: a lost context paints blank, so drop to the CSS sky.
            // Unmounting (navigating to a case page) also loses the context on purpose —
            // by the next tick that canvas has left the document, so it isn't a failure.
            const canvas = gl.domElement
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault()
              setTimeout(() => {
                if (!canvas.isConnected) return
                console.warn('[FlightDeck] WebGL context lost — using static sky')
                setWebglFailed()
              }, 0)
            })
          }}
          eventSource={eventSource}
          eventPrefix="client"
        >
          <PerformanceMonitor
            onDecline={() => setDeclined(true)}
            flipflops={2}
            onFallback={() => setDeclined(true)}
          />
          <Suspense fallback={null}>
            <FlightScene reducedMotion={reducedMotion} quality={quality} />
          </Suspense>
        </Canvas>
        </SceneBoundary>
      ) : (
        <div className="absolute inset-0 sky-fallback" />
      )}

      <div ref={dimRef} className="absolute inset-0 pointer-events-none bg-ink" style={{ opacity: 0 }} />
    </div>
  )
}
