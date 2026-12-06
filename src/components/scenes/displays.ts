/**
 * 2D canvas renderers for the cockpit displays (MFDs + HUD combiner).
 * Pure drawing functions — the R3F components own the canvases/textures.
 */
import { portfolio, SECTIONS } from '@/data/portfolio'

export const SYMBOLOGY = '#ffb27a'
export const SYMBOLOGY_DIM = 'rgba(255, 178, 122, 0.42)'
export const ACCENT = '#ff5f1f'
const BG = '#050607'

let monoFamily = 'monospace'
/** Resolve the next/font family once fonts are ready (canvas can't read CSS vars) */
export function resolveMonoFamily() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--font-martian').trim()
  if (v) monoFamily = v
}
const font = (weight: number, size: number) => `${weight} ${size}px ${monoFamily}`

/* ------------------------------------------------------------------ */
/* Shared MFD chrome                                                    */
/* ------------------------------------------------------------------ */

export const MFD_W = 512
export const MFD_H = 420

/** Bottom option-select-button legends, one per section */
export const OSB = SECTIONS.slice(1).map((s) => ({ id: s.id, label: s.label.split(' ')[0].slice(0, 4).toUpperCase() }))

function chrome(ctx: CanvasRenderingContext2D, title: string, hoverOsb: number) {
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, MFD_W, MFD_H)

  // Subtle raster lines, like a real AMLCD up close
  ctx.fillStyle = 'rgba(255,255,255,0.018)'
  for (let y = 0; y < MFD_H; y += 3) ctx.fillRect(0, y, MFD_W, 1)

  ctx.strokeStyle = SYMBOLOGY_DIM
  ctx.lineWidth = 2
  ctx.strokeRect(10, 10, MFD_W - 20, MFD_H - 20)

  ctx.fillStyle = SYMBOLOGY
  ctx.font = font(600, 20)
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 26, 36)

  // OSB legends along the bottom edge
  const slot = (MFD_W - 40) / OSB.length
  OSB.forEach((o, i) => {
    const cx = 20 + slot * i + slot / 2
    const hot = i === hoverOsb
    if (hot) {
      ctx.fillStyle = ACCENT
      ctx.fillRect(cx - slot / 2 + 4, MFD_H - 52, slot - 8, 30)
    }
    ctx.fillStyle = hot ? BG : SYMBOLOGY
    ctx.font = font(500, 15)
    ctx.textAlign = 'center'
    ctx.fillText(o.label, cx, MFD_H - 37)
    ctx.textAlign = 'left'
  })
}

/** Map a canvas-space point to an OSB index, or -1 */
export function osbAt(x: number, y: number) {
  if (y < MFD_H - 56 || y > MFD_H - 18) return -1
  const slot = (MFD_W - 40) / OSB.length
  const i = Math.floor((x - 20) / slot)
  return i >= 0 && i < OSB.length ? i : -1
}

/* ------------------------------------------------------------------ */
/* NAV page — section directory                                         */
/* ------------------------------------------------------------------ */

export const NAV_ROW_Y0 = 78
export const NAV_ROW_H = 40

export function drawNav(ctx: CanvasRenderingContext2D, hoverRow: number, hoverOsb: number) {
  chrome(ctx, 'NAV / WAYPOINTS', hoverOsb)
  const rows = SECTIONS.slice(1)
  rows.forEach((s, i) => {
    const y = NAV_ROW_Y0 + i * NAV_ROW_H
    const hot = i === hoverRow
    if (hot) {
      ctx.fillStyle = ACCENT
      ctx.fillRect(22, y - 2, MFD_W - 44, NAV_ROW_H - 6)
    }
    ctx.fillStyle = hot ? BG : SYMBOLOGY
    ctx.font = font(500, 18)
    ctx.fillText(`WP${s.index}`, 32, y + NAV_ROW_H / 2 - 4)
    ctx.font = font(400, 18)
    ctx.fillText(s.label.toUpperCase(), 120, y + NAV_ROW_H / 2 - 4)
    ctx.textAlign = 'right'
    ctx.fillStyle = hot ? BG : SYMBOLOGY_DIM
    ctx.fillText(`${String((i + 1) * 28).padStart(3, '0')}°`, MFD_W - 34, y + NAV_ROW_H / 2 - 4)
    ctx.textAlign = 'left'
  })
}

export function navRowAt(y: number) {
  const i = Math.floor((y - NAV_ROW_Y0 + 2) / NAV_ROW_H)
  return i >= 0 && i < SECTIONS.length - 1 ? i : -1
}

/* ------------------------------------------------------------------ */
/* RADAR page — projects as contacts                                    */
/* ------------------------------------------------------------------ */

const CONTACTS = portfolio.mission_archive.map((p, i) => {
  // "CoachELA — AI Coding Coach" → COA; "FashionAI Assistant" → FA
  const words = p.title
    .split('—')[0]
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  const code = (words.length > 1 ? words.map((w) => w[0]).join('') : words[0] ?? '?').slice(0, 3).toUpperCase()
  // Spread contacts across the scope deterministically
  const angle = -Math.PI * 0.82 + (i / Math.max(1, portfolio.mission_archive.length - 1)) * Math.PI * 0.64
  const range = 0.42 + ((i * 37) % 50) / 100
  return { code, angle, range }
})

export function drawRadar(ctx: CanvasRenderingContext2D, t: number, hoverOsb: number, hot: boolean) {
  chrome(ctx, 'RDR / MISSIONS', hoverOsb)
  const cx = MFD_W / 2
  const cy = MFD_H - 70
  const R = 290

  ctx.save()
  ctx.beginPath()
  ctx.rect(14, 56, MFD_W - 28, MFD_H - 128)
  ctx.clip()

  ctx.strokeStyle = SYMBOLOGY_DIM
  ctx.lineWidth = 1.5
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath()
    ctx.arc(cx, cy, (R * k) / 3, Math.PI, Math.PI * 2)
    ctx.stroke()
  }
  for (let a = -150; a <= -30; a += 30) {
    const r = (a * Math.PI) / 180
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(r) * R, cy + Math.sin(r) * R)
    ctx.stroke()
  }

  // Sweep
  const sweep = -Math.PI + ((t * 0.9) % 1) * Math.PI
  const grad = ctx.createConicGradient(sweep - 0.5, cx, cy)
  grad.addColorStop(0, 'rgba(255,178,122,0)')
  grad.addColorStop(0.08, 'rgba(255,178,122,0.22)')
  grad.addColorStop(0.0801, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.arc(cx, cy, R, sweep - 0.5, sweep)
  ctx.closePath()
  ctx.fill()

  // Contacts brighten as the sweep passes
  CONTACTS.forEach((c) => {
    let since = sweep - c.angle
    if (since < 0) since += Math.PI * 2
    const glow = Math.max(0.25, 1 - since / 2.2)
    const x = cx + Math.cos(c.angle) * R * c.range
    const y = cy + Math.sin(c.angle) * R * c.range
    ctx.globalAlpha = hot ? 1 : glow
    ctx.fillStyle = hot ? ACCENT : SYMBOLOGY
    ctx.fillRect(x - 6, y - 6, 12, 12)
    ctx.font = font(500, 15)
    ctx.fillText(c.code, x + 12, y - 10)
    ctx.globalAlpha = 1
  })
  ctx.restore()

  ctx.fillStyle = SYMBOLOGY_DIM
  ctx.font = font(400, 14)
  ctx.textAlign = 'right'
  ctx.fillText(`${CONTACTS.length} CONTACTS`, MFD_W - 28, 36)
  ctx.textAlign = 'left'
}

/* ------------------------------------------------------------------ */
/* SYS page — pilot data                                                */
/* ------------------------------------------------------------------ */

export function drawSys(ctx: CanvasRenderingContext2D, hoverOsb: number, hot: boolean) {
  chrome(ctx, 'SYS / PILOT', hoverOsb)
  const { pilot } = portfolio
  const rows: [string, string][] = [
    ['CALLSIGN', pilot.callsign.toUpperCase()],
    ['BASE', pilot.education.short.toUpperCase()],
    ['DEGREE', 'B.E. CSE'],
    ['CGPA', `${pilot.education.cgpa} / 10`],
    ['GRAD', 'JUL 2027'],
    ['STATUS', 'AVAILABLE'],
  ]
  rows.forEach(([k, v], i) => {
    const y = 84 + i * 40
    ctx.fillStyle = SYMBOLOGY_DIM
    ctx.font = font(400, 16)
    ctx.fillText(k, 32, y)
    ctx.fillStyle = hot && i === 0 ? ACCENT : SYMBOLOGY
    ctx.font = font(600, 18)
    ctx.textAlign = 'right'
    ctx.fillText(v, MFD_W - 32, y)
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(255,178,122,0.12)'
    ctx.fillRect(32, y + 16, MFD_W - 64, 1)
  })
}

/* ------------------------------------------------------------------ */
/* HUD combiner symbology                                               */
/* ------------------------------------------------------------------ */

export const HUD_SIZE = 512

export function drawHud(
  ctx: CanvasRenderingContext2D,
  { roll, pitch, heading, speed, altitude }: { roll: number; pitch: number; heading: number; speed: number; altitude: number }
) {
  const S = HUD_SIZE
  ctx.clearRect(0, 0, S, S)
  ctx.strokeStyle = SYMBOLOGY
  ctx.fillStyle = SYMBOLOGY
  ctx.lineWidth = 2.5
  ctx.font = font(500, 18)
  ctx.textBaseline = 'middle'

  // Pitch ladder — rotates with roll, slides with pitch
  ctx.save()
  ctx.beginPath()
  ctx.rect(60, 70, S - 120, S - 150)
  ctx.clip()
  ctx.translate(S / 2, S / 2 + pitch * 420)
  ctx.rotate(-roll)
  const pxPerDeg = 13
  for (let deg = -20; deg <= 20; deg += 5) {
    const y = -deg * pxPerDeg
    const w = deg === 0 ? 210 : 70
    const gap = deg === 0 ? 40 : 34
    ctx.setLineDash(deg < 0 ? [10, 8] : [])
    ctx.beginPath()
    ctx.moveTo(-gap - w, y)
    ctx.lineTo(-gap, y)
    ctx.moveTo(gap, y)
    ctx.lineTo(gap + w, y)
    if (deg !== 0) {
      const tick = deg > 0 ? 10 : -10
      ctx.moveTo(-gap - w, y)
      ctx.lineTo(-gap - w, y + tick)
      ctx.moveTo(gap + w, y)
      ctx.lineTo(gap + w, y + tick)
    }
    ctx.stroke()
    if (deg !== 0) {
      ctx.textAlign = 'right'
      ctx.fillText(String(Math.abs(deg)), -gap - w - 8, y)
      ctx.textAlign = 'left'
    }
  }
  ctx.setLineDash([])
  ctx.restore()

  // Flight path marker
  const cx = S / 2
  const cy = S / 2
  ctx.beginPath()
  ctx.arc(cx, cy, 11, 0, Math.PI * 2)
  ctx.moveTo(cx - 11, cy)
  ctx.lineTo(cx - 34, cy)
  ctx.moveTo(cx + 11, cy)
  ctx.lineTo(cx + 34, cy)
  ctx.moveTo(cx, cy - 11)
  ctx.lineTo(cx, cy - 24)
  ctx.stroke()

  // Heading tape
  const tapeY = 40
  ctx.save()
  ctx.beginPath()
  ctx.rect(120, 14, S - 240, 52)
  ctx.clip()
  const pxPerHdg = 6
  const start = Math.floor((heading - 25) / 5) * 5
  for (let h = start; h <= heading + 25; h += 5) {
    const x = cx + (h - heading) * pxPerHdg
    const major = h % 10 === 0
    ctx.beginPath()
    ctx.moveTo(x, tapeY + 10)
    ctx.lineTo(x, tapeY + (major ? -2 : 4))
    ctx.stroke()
    if (major) {
      ctx.textAlign = 'center'
      ctx.font = font(500, 15)
      ctx.fillText(String(((h % 360) + 360) % 360 / 10 | 0).padStart(2, '0'), x, tapeY - 16)
      ctx.textAlign = 'left'
    }
  }
  ctx.restore()
  ctx.beginPath()
  ctx.moveTo(cx, tapeY + 14)
  ctx.lineTo(cx - 7, tapeY + 24)
  ctx.lineTo(cx + 7, tapeY + 24)
  ctx.closePath()
  ctx.fill()

  // Speed / altitude boxes
  ctx.font = font(600, 20)
  ctx.lineWidth = 2
  ctx.strokeRect(28, cy - 18, 78, 36)
  ctx.textAlign = 'center'
  ctx.fillText(String(Math.round(speed)), 67, cy + 1)
  ctx.strokeRect(S - 120, cy - 18, 92, 36)
  ctx.fillText(String(Math.round(altitude / 10) * 10), S - 74, cy + 1)
  ctx.font = font(400, 14)
  ctx.fillText('KTS', 67, cy + 34)
  ctx.fillText('FT', S - 74, cy + 34)

  // Waterline callsign
  ctx.font = font(500, 16)
  ctx.fillText('KT', cx, S - 40)
  ctx.textAlign = 'left'
}
