'use client'

import { useEffect, useRef } from 'react'
import { REDUCED_MOTION, useMediaQuery } from '@/lib/useMediaQuery'

/** Anything the pilot can act on. Oversized targets (whole rows) don't lock. */
const TARGETS = 'a[href], button, [role="option"], [data-lock]'
const FINE_POINTER = '(hover: hover) and (pointer: fine)'
const ROAM = 13 // half-size of the free reticle, px
const PAD = 6 // gap between a locked target and the brackets
const ARM = 9 // bracket arm length

/**
 * Target-designator cursor. Four brackets roam with the pointer and snap
 * around whatever it's over — a DOM control, or an MFD in the 3D cockpit
 * (detected through the pointer cursor the scene sets on <body>).
 * Mouse and trackpad only; touch keeps the native behaviour.
 */
export const TargetCursor = () => {
  const fine = useMediaQuery(FINE_POINTER, false)
  const reduced = useMediaQuery(REDUCED_MOTION, true)
  if (!fine) return null
  return <Reticle reduced={reduced} />
}

const Reticle = ({ reduced }: { reduced: boolean }) => {
  const root = useRef<HTMLDivElement>(null)
  const corners = useRef<(HTMLSpanElement | null)[]>([])
  const dot = useRef<HTMLSpanElement>(null)
  const tag = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    document.documentElement.classList.add('has-reticle')

    let px = -100
    let py = -100
    let seen = false
    let pressed = false
    let target: Element | null = null
    let shownTag = ''
    const box = { x0: 0, y0: 0, x1: 0, y1: 0 }

    const pick = (node: EventTarget | null) => {
      const t = node instanceof Element ? node.closest(TARGETS) : null
      if (!t) return null
      const r = t.getBoundingClientRect()
      return r.width > window.innerWidth * 0.7 || r.height > window.innerHeight * 0.5 ? null : t
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      px = e.clientX
      py = e.clientY
      target = pick(e.target)
      if (!seen) {
        seen = true
        Object.assign(box, { x0: px - ROAM, y0: py - ROAM, x1: px + ROAM, y1: py + ROAM })
        el.style.opacity = '1'
      }
    }
    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget) return
      seen = false
      el.style.opacity = '0'
    }
    const onDown = () => (pressed = true)
    const onUp = () => (pressed = false)

    let raf = 0
    let tick = 0
    const loop = () => {
      // Content scrolls and overlays open under a still pointer — re-check what's beneath it
      if (seen && ++tick % 4 === 0) target = pick(document.elementFromPoint(px, py))
      let x0: number, y0: number, x1: number, y1: number
      let locked = true
      let label = ''
      if (target?.isConnected) {
        const r = target.getBoundingClientRect()
        ;[x0, y0, x1, y1] = [r.left - PAD, r.top - PAD, r.right + PAD, r.bottom + PAD]
        label = target.getAttribute('data-lock') ?? ''
      } else if (document.body.style.cursor === 'pointer') {
        // Hovering an MFD inside the WebGL cockpit
        ;[x0, y0, x1, y1] = [px - 26, py - 20, px + 26, py + 20]
        label = 'MFD'
      } else {
        locked = false
        ;[x0, y0, x1, y1] = [px - ROAM, py - ROAM, px + ROAM, py + ROAM]
      }
      if (pressed) [x0, y0, x1, y1] = [x0 + 3, y0 + 3, x1 - 3, y1 - 3]

      const k = reduced ? 1 : locked ? 0.3 : 0.45
      box.x0 += (x0 - box.x0) * k
      box.y0 += (y0 - box.y0) * k
      box.x1 += (x1 - box.x1) * k
      box.y1 += (y1 - box.y1) * k

      const pos = [
        [box.x0, box.y0],
        [box.x1 - ARM, box.y0],
        [box.x0, box.y1 - ARM],
        [box.x1 - ARM, box.y1 - ARM],
      ]
      corners.current.forEach((c, i) => {
        if (c) c.style.transform = `translate3d(${pos[i][0]}px,${pos[i][1]}px,0)`
      })
      if (dot.current) dot.current.style.transform = `translate3d(${px - 1.5}px,${py - 1.5}px,0)`
      el.dataset.locked = locked ? '1' : '0'

      const text = locked ? (label ? `Lock · ${label}` : 'Lock') : ''
      if (tag.current) {
        if (text !== shownTag) {
          tag.current.textContent = text
          shownTag = text
        }
        tag.current.style.transform = `translate3d(${box.x0}px,${box.y0 - 17}px,0)`
      }
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.addEventListener('mouseout', onOut)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseout', onOut)
      document.documentElement.classList.remove('has-reticle')
    }
  }, [reduced])

  return (
    <div ref={root} className="reticle" aria-hidden="true" data-locked="0">
      {['border-l border-t', 'border-r border-t', 'border-l border-b', 'border-r border-b'].map((b, i) => (
        <span
          key={b}
          ref={(n) => {
            corners.current[i] = n
          }}
          className={`reticle-corner ${b}`}
        />
      ))}
      <span ref={dot} className="reticle-dot" />
      <span ref={tag} className="reticle-tag label" />
    </div>
  )
}
