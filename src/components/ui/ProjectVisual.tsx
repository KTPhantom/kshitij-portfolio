'use client'

import { useEffect, useRef } from 'react'
import type { VisualType } from '@/data/portfolio'

export type { VisualType }

interface ProjectVisualProps {
  type: VisualType
  accent?: string
  className?: string
}

const BONE_DIM = 'rgba(236, 231, 222, 0.55)'
const BONE_FAINT = 'rgba(236, 231, 222, 0.28)'
/** Canvas can't read CSS vars in ctx.font — resolved once on mount */
let MONO = 'ui-monospace, monospace'
const resolveMono = () => {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-martian').trim()
  if (v) MONO = `${v}, ui-monospace, monospace`
}

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, accent: string) => void

/* ---- F1 telemetry: scrolling throttle / brake / steering traces ---- */
const drawTelemetry: DrawFn = (ctx, w, h, t, accent) => {
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.06)'
  ctx.lineWidth = 1
  for (let x = (t * 30) % 40; x < w; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
  }
  for (let y = 0; y < h; y += 28) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
  }

  const traces = [
    { color: accent, base: 0.3, amp: 0.16, freq: 1.9, phase: 0 },
    { color: BONE_DIM, base: 0.55, amp: 0.1, freq: 2.7, phase: 1.4 },
    { color: BONE_FAINT, base: 0.78, amp: 0.06, freq: 4.1, phase: 2.6 },
  ]
  traces.forEach(({ color, base, amp, freq, phase }) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let x = 0; x <= w; x += 3) {
      const k = (x / w) * 6 + t * freq + phase
      // Layered sines read as organic driver input
      const y = h * (base + amp * (Math.sin(k) * 0.6 + Math.sin(k * 2.7) * 0.3 + Math.sin(k * 0.53) * 0.4))
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  })

  // Scan cursor
  const sx = ((t * 60) % (w + 40)) - 20
  ctx.fillStyle = 'rgba(255, 95, 31, 0.07)'
  ctx.fillRect(sx - 14, 0, 28, h)
  ctx.strokeStyle = accent
  ctx.globalAlpha = 0.7
  ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke()
  ctx.globalAlpha = 1
}

/* ---- Computer vision: detection boxes sweeping a garment grid ---- */
const drawVision: DrawFn = (ctx, w, h, t, accent) => {
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.05)'
  ctx.lineWidth = 1
  const cell = 26
  for (let x = 0; x < w; x += cell) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
  for (let y = 0; y < h; y += cell) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }

  // Deterministic pseudo-random detections that drift over time
  const seedRand = (n: number) => {
    const s = Math.sin(n * 127.1) * 43758.5453
    return s - Math.floor(s)
  }
  const epoch = Math.floor(t / 1.6)
  for (let i = 0; i < 4; i++) {
    const r1 = seedRand(epoch * 7 + i * 13)
    const r2 = seedRand(epoch * 11 + i * 17)
    const r3 = seedRand(epoch * 5 + i * 23)
    const bw = 50 + r3 * 70
    const bh = 40 + r2 * 50
    const bx = r1 * (w - bw)
    const by = r2 * (h - bh)
    const life = (t / 1.6) % 1
    const alpha = life < 0.15 ? life / 0.15 : life > 0.8 ? (1 - life) / 0.2 : 1

    ctx.globalAlpha = alpha * 0.9
    ctx.strokeStyle = i === 0 ? accent : 'rgba(236, 231, 222, 0.55)'
    ctx.lineWidth = i === 0 ? 1.5 : 1
    ctx.strokeRect(bx, by, bw, bh)
    // Corner ticks
    ctx.fillStyle = i === 0 ? accent : 'rgba(236, 231, 222, 0.55)'
    ctx.fillRect(bx - 1, by - 1, 6, 2)
    ctx.fillRect(bx - 1, by - 1, 2, 6)
    ctx.font = `9px ${MONO}`
    ctx.fillText(`${(0.72 + seedRand(epoch + i) * 0.27).toFixed(2)}`, bx + 3, by + 11)
    ctx.globalAlpha = 1
  }

  // Sweep line
  const sy = ((t * 45) % (h + 30)) - 15
  const grad = ctx.createLinearGradient(0, sy - 20, 0, sy)
  grad.addColorStop(0, 'rgba(255, 95, 31, 0)')
  grad.addColorStop(1, 'rgba(255, 95, 31, 0.12)')
  ctx.fillStyle = grad
  ctx.fillRect(0, sy - 20, w, 20)
}

/* ---- IoT sensors: pulsing nodes on a field map ---- */
const drawSensors: DrawFn = (ctx, w, h, t, accent) => {
  const nodes = [
    [0.15, 0.3], [0.32, 0.62], [0.48, 0.25], [0.6, 0.7], [0.75, 0.4], [0.88, 0.6], [0.25, 0.85], [0.7, 0.15],
  ]
  // Field connections
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.12)'
  ctx.lineWidth = 1
  for (let i = 0; i < nodes.length - 1; i++) {
    ctx.beginPath()
    ctx.moveTo(nodes[i][0] * w, nodes[i][1] * h)
    ctx.lineTo(nodes[i + 1][0] * w, nodes[i + 1][1] * h)
    ctx.stroke()
  }
  nodes.forEach(([nx, ny], i) => {
    const x = nx * w, y = ny * h
    const pulse = ((t * 0.7 + i * 0.35) % 1)
    ctx.beginPath()
    ctx.arc(x, y, 3 + pulse * 16, 0, Math.PI * 2)
    ctx.strokeStyle = accent
    ctx.globalAlpha = (1 - pulse) * 0.5
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(x, y, 2.5, 0, Math.PI * 2)
    ctx.fillStyle = i % 3 === 0 ? accent : BONE_DIM
    ctx.fill()
  })
  // Data packet travelling along the chain
  const seg = (t * 0.35) % (nodes.length - 1)
  const si = Math.floor(seg)
  const f = seg - si
  const px = (nodes[si][0] + (nodes[si + 1][0] - nodes[si][0]) * f) * w
  const py = (nodes[si][1] + (nodes[si + 1][1] - nodes[si][1]) * f) * h
  ctx.beginPath()
  ctx.arc(px, py, 3, 0, Math.PI * 2)
  ctx.fillStyle = '#ece7de'
  ctx.fill()
}

/* ---- Match graph: two clusters, edges lighting up on match ---- */
const drawGraph: DrawFn = (ctx, w, h, t, accent) => {
  const left = [0.18, 0.3, 0.42, 0.54, 0.66, 0.78].map((y, i) => [0.18 + (i % 2) * 0.06, y] as const)
  const right = [0.22, 0.38, 0.52, 0.68, 0.8].map((y, i) => [0.82 - (i % 2) * 0.06, y] as const)

  // Active match rotates
  const active = Math.floor(t * 0.8) % left.length
  const activeR = Math.floor(t * 0.53) % right.length

  left.forEach(([nx, ny], i) => {
    right.forEach(([rx, ry], j) => {
      const isActive = i === active && j === activeR
      ctx.beginPath()
      ctx.moveTo(nx * w, ny * h)
      const mx = w * 0.5
      ctx.bezierCurveTo(mx, ny * h, mx, ry * h, rx * w, ry * h)
      ctx.strokeStyle = isActive ? accent : 'rgba(236, 231, 222, 0.05)'
      ctx.lineWidth = isActive ? 1.5 : 1
      ctx.stroke()
    })
  })
  const drawNode = (x: number, y: number, hot: boolean) => {
    ctx.beginPath()
    ctx.arc(x, y, hot ? 4 : 3, 0, Math.PI * 2)
    ctx.fillStyle = hot ? accent : BONE_DIM
    ctx.fill()
    if (hot) {
      ctx.beginPath()
      ctx.arc(x, y, 8, 0, Math.PI * 2)
      ctx.strokeStyle = accent
      ctx.globalAlpha = 0.4
      ctx.stroke()
      ctx.globalAlpha = 1
    }
  }
  left.forEach(([nx, ny], i) => drawNode(nx * w, ny * h, i === active))
  right.forEach(([rx, ry], j) => drawNode(rx * w, ry * h, j === activeR))
}

/* ---- Candlesticks drifting with a moving average ---- */
const drawCandles: DrawFn = (ctx, w, h, t, accent) => {
  const n = 24
  const cw = w / n
  const price = (i: number) =>
    0.5 + 0.18 * Math.sin(i * 0.4) + 0.1 * Math.sin(i * 1.7) + 0.05 * Math.sin(i * 3.1)

  const offset = t * 1.2
  const first = Math.floor(offset)
  const frac = offset - first

  ctx.save()
  ctx.translate(-frac * cw, 0)
  for (let k = 0; k <= n; k++) {
    const i = first + k
    const o = price(i)
    const c = price(i + 1)
    const hi = Math.min(o, c) - 0.04
    const lo = Math.max(o, c) + 0.04
    const up = c < o // canvas y grows downward
    const x = k * cw + cw / 2

    ctx.strokeStyle = up ? accent : BONE_DIM
    ctx.beginPath()
    ctx.moveTo(x, hi * h)
    ctx.lineTo(x, lo * h)
    ctx.stroke()
    ctx.fillStyle = up ? accent : BONE_DIM
    const top = Math.min(o, c) * h
    const bot = Math.max(o, c) * h
    ctx.globalAlpha = 0.85
    ctx.fillRect(x - cw * 0.28, top, cw * 0.56, Math.max(1.5, bot - top))
    ctx.globalAlpha = 1
  }
  // Moving average
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.5)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let k = 0; k <= n; k++) {
    const i = first + k
    const avg = (price(i - 1) + price(i) + price(i + 1) + price(i + 2)) / 4
    const x = k * cw + cw / 2
    if (k === 0) ctx.moveTo(x, avg * h)
    else ctx.lineTo(x, avg * h)
  }
  ctx.stroke()
  ctx.restore()
}

/* ---- Code review: editor lines, a diff hunk under review, approve tick ---- */
const drawCode: DrawFn = (ctx, w, h, t, accent) => {
  const lh = 15
  const rows = Math.ceil(h / lh) + 1
  const cycle = 4.2
  const phase = (t % cycle) / cycle
  const epoch = Math.floor(t / cycle)
  const rand = (n: number) => {
    const s = Math.sin(n * 91.7 + 13.1) * 43758.5453
    return s - Math.floor(s)
  }
  const hunk = 3 + (epoch % 4) * 2 // diff block moves each cycle
  ctx.font = `9px ${MONO}`
  for (let r = 0; r < rows; r++) {
    const y = 14 + r * lh
    const inHunk = r >= hunk && r < hunk + 3
    // Gutter
    ctx.fillStyle = BONE_FAINT
    ctx.fillText(String(r + 1).padStart(2, '0'), 10, y + 3)
    if (inHunk) {
      ctx.fillStyle = 'rgba(255, 95, 31, 0.09)'
      ctx.fillRect(30, y - 8, w - 40, lh - 2)
      ctx.fillStyle = accent
      ctx.fillText(r === hunk ? '−' : '+', 32, y + 3)
    }
    // Code tokens as bars — indentation reads as structure
    const indent = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1][(r + epoch) % 10] * 14
    let x = 44 + indent
    const tokens = 2 + Math.floor(rand(r + epoch * 3) * 4)
    for (let k = 0; k < tokens; k++) {
      const tw = 10 + rand(r * 7 + k) * 42
      if (x + tw > w - 16) break
      ctx.fillStyle = inHunk ? (k === 0 ? accent : 'rgba(236, 231, 222, 0.7)') : k === 0 ? BONE_DIM : 'rgba(236, 231, 222, 0.18)'
      ctx.fillRect(x, y - 3, tw, 4)
      x += tw + 6
    }
  }
  // Review card fades in beside the hunk, then "approved"
  const cy = 14 + hunk * lh - 8
  const a = phase < 0.25 ? phase / 0.25 : phase > 0.85 ? (1 - phase) / 0.15 : 1
  const cw = Math.min(150, w * 0.42)
  const cx = w - cw - 14
  ctx.globalAlpha = a
  ctx.fillStyle = '#0f1114'
  ctx.fillRect(cx, cy + lh * 3 + 6, cw, 46)
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.24)'
  ctx.strokeRect(cx + 0.5, cy + lh * 3 + 6.5, cw - 1, 45)
  ctx.fillStyle = BONE_DIM
  ctx.fillText('EXPLAIN · DIFF 3 LINES', cx + 8, cy + lh * 3 + 22)
  ctx.fillStyle = phase > 0.55 ? accent : BONE_FAINT
  ctx.fillText(phase > 0.55 ? '✓ APPROVED' : '… REVIEWING', cx + 8, cy + lh * 3 + 40)
  ctx.globalAlpha = 1
}

/* ---- Agent pipeline: feeds → summarize → format → email, packets in flight ---- */
const drawPipeline: DrawFn = (ctx, w, h, t, accent) => {
  const stages = ['RSS', 'GEMINI', 'FORMAT', 'EMAIL']
  const pad = 26
  const bw = Math.min(70, (w - pad * 2) / stages.length - 18)
  const gap = (w - pad * 2 - bw * stages.length) / (stages.length - 1)
  const by = h * 0.5 - 18
  const bh = 36
  const xs = stages.map((_, i) => pad + i * (bw + gap))

  // Rails
  ctx.strokeStyle = 'rgba(236, 231, 222, 0.14)'
  ctx.lineWidth = 1
  for (let i = 0; i < stages.length - 1; i++) {
    ctx.beginPath()
    ctx.moveTo(xs[i] + bw, by + bh / 2)
    ctx.lineTo(xs[i + 1], by + bh / 2)
    ctx.stroke()
  }
  // Packets: several in flight, staggered
  for (let p = 0; p < 5; p++) {
    const u = ((t * 0.22 + p * 0.21) % 1) * (stages.length - 1)
    const seg = Math.floor(u)
    const f = u - seg
    const x = xs[seg] + bw + f * (xs[seg + 1] - xs[seg] - bw)
    ctx.fillStyle = p === 0 ? accent : BONE_DIM
    ctx.fillRect(x - 3, by + bh / 2 - 2, 6, 4)
  }
  // Stages
  const active = Math.floor(t * 0.88) % stages.length
  ctx.font = `9px ${MONO}`
  ctx.textAlign = 'center'
  stages.forEach((s, i) => {
    const hot = i === active
    ctx.strokeStyle = hot ? accent : 'rgba(236, 231, 222, 0.3)'
    ctx.strokeRect(xs[i] + 0.5, by + 0.5, bw - 1, bh - 1)
    ctx.fillStyle = hot ? accent : BONE_DIM
    ctx.fillText(s, xs[i] + bw / 2, by + bh / 2 + 3)
  })
  // Feed lines in, digest sections out
  ctx.textAlign = 'left'
  for (let k = 0; k < 3; k++) {
    const y = by - 26 + k * 9 + bh + 40
    ctx.fillStyle = BONE_FAINT
    ctx.fillRect(xs[0], y, bw * (0.5 + ((k * 0.37) % 0.5)), 2)
  }
  const out = Math.floor((t * 2) % 12) + 1
  ctx.fillStyle = BONE_DIM
  ctx.fillText(`SECTION ${String(out).padStart(2, '0')} / 12`, xs[stages.length - 1] - 10, by - 14)
  ctx.fillStyle = BONE_FAINT
  ctx.fillText('GH ACTIONS CRON · ₹0/MO', pad, by - 14)
}

/* ---- Job matcher: listings fall through eligibility gates; rejects strike out ---- */
const drawFilter: DrawFn = (ctx, w, h, t, accent) => {
  const gates = ['FRESH', 'UNIQUE', 'LEGIT', 'FIT']
  const lane = h / (gates.length + 1)
  ctx.font = `9px ${MONO}`
  // Gate lines
  gates.forEach((g, i) => {
    const y = lane * (i + 1)
    ctx.strokeStyle = 'rgba(236, 231, 222, 0.1)'
    ctx.setLineDash([3, 5])
    ctx.beginPath()
    ctx.moveTo(70, y)
    ctx.lineTo(w - 14, y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = BONE_FAINT
    ctx.fillText(g, 14, y + 3)
  })
  const rand = (n: number) => {
    const s = Math.sin(n * 47.3 + 3.7) * 43758.5453
    return s - Math.floor(s)
  }
  const cols = Math.max(3, Math.floor((w - 90) / 46))
  for (let c = 0; c < cols; c++) {
    const speed = 0.16 + rand(c) * 0.08
    const cycle = t * speed + rand(c + 9)
    const n = Math.floor(cycle)
    const f = cycle - n
    // Which gate (if any) rejects this listing
    const r = rand(c * 31 + n * 7)
    const failAt = r < 0.18 ? 0 : r < 0.32 ? 1 : r < 0.42 ? 2 : r < 0.62 ? 3 : -1
    const stopY = failAt >= 0 ? lane * (failAt + 1) : h + 20
    const y = Math.min(stopY, -10 + f * (h + 30))
    const x = 84 + c * 46
    const stopped = failAt >= 0 && y >= stopY
    ctx.globalAlpha = stopped ? Math.max(0, 1 - (f * (h + 30) - stopY) / 60) : 1
    ctx.strokeStyle = stopped ? 'rgba(236, 231, 222, 0.35)' : failAt < 0 && f > 0.75 ? accent : BONE_DIM
    ctx.strokeRect(x + 0.5, y - 7.5, 30, 15)
    ctx.fillStyle = ctx.strokeStyle
    ctx.fillRect(x + 4, y - 2, 14 + rand(c + n) * 8, 3)
    if (stopped) {
      ctx.beginPath()
      ctx.moveTo(x - 2, y)
      ctx.lineTo(x + 32, y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
}

const DRAWS: Record<VisualType, DrawFn> = {
  telemetry: drawTelemetry,
  vision: drawVision,
  sensors: drawSensors,
  graph: drawGraph,
  candles: drawCandles,
  code: drawCode,
  pipeline: drawPipeline,
  filter: drawFilter,
}

/**
 * Hand-built animated canvas vignette for a project card. Runs only while
 * on screen; renders a single static frame under prefers-reduced-motion.
 */
export const ProjectVisual = ({ type, accent = '#ff5f1f', className = '' }: ProjectVisualProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    resolveMono()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let running = false
    let w = 0
    let h = 0
    const t0 = performance.now()

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const frame = (now: number) => {
      ctx.clearRect(0, 0, w, h)
      // Reduced motion: one representative frame, a few seconds in
      DRAWS[type](ctx, w, h, reduced ? 3.2 : (now - t0) / 1000, accent)
      if (!reduced && running) raf = requestAnimationFrame(frame)
    }

    const start = () => {
      if (running) return
      running = true
      resize()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.05 }
    )
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
      stop()
    }
  }, [type, accent])

  return <canvas ref={canvasRef} className={`w-full h-full block ${className}`} aria-hidden="true" />
}

/**
 * Mission footage. A real screen recording (muted, inline, plays only while
 * on screen) when one is supplied; the live canvas readout otherwise.
 */
export const ProjectMedia = ({
  type,
  video,
  poster,
  title,
}: {
  type: VisualType
  video?: string
  poster?: string
  title: string
}) => {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.25 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [video])

  if (video) {
    return (
      <video
        ref={videoRef}
        className="w-full h-full object-cover block"
        src={video}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${title} — screen recording`}
      />
    )
  }
  return <ProjectVisual type={type} />
}
