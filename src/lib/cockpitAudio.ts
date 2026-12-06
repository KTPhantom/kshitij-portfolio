import { flightState } from '@/components/scenes/flightState'

/**
 * Cockpit soundscape, fully synthesised with Web Audio — no files to load.
 *
 *   engine  brown noise → lowpass  +  detuned saw drone → lowpass  +  faint turbine whine
 *   wind    white noise → bandpass, gain/frequency follow scroll speed and the climb-out
 *   click   short sine blip + noise tick, fired on navigation
 *
 * The AudioContext is created lazily inside a user gesture (browser autoplay
 * rules), suspended while the tab is hidden, and every level is ramped with
 * setTargetAtTime so nothing ever pops.
 */

const MASTER_ON = 0.85
const STORAGE_KEY = 'kt-cockpit-sound'

interface Graph {
  ctx: AudioContext
  master: GainNode
  engine: GainNode
  whine: OscillatorNode
  whineGain: GainNode
  drone: OscillatorNode[]
  wind: GainNode
  windFilter: BiquadFilterNode
}

let graph: Graph | null = null
let enabled = false
let raf = 0
let spool = 0 // 0..1 engine spool-up after enabling

function noiseBuffer(ctx: AudioContext, seconds: number, brown: boolean) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    if (brown) {
      // Integrated white noise: the deep rumble of an engine bay
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    } else {
      data[i] = white
    }
  }
  return buffer
}

function loop(ctx: AudioContext, buffer: AudioBuffer) {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.start()
  return src
}

function build(): Graph {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC({ latencyHint: 'playback' })

  const master = ctx.createGain()
  master.gain.value = 0
  // Gentle limiter so clicks over the engine never clip on laptop speakers
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.ratio.value = 6
  master.connect(limiter).connect(ctx.destination)

  /* ---- Engine bed ---- */
  const engine = ctx.createGain()
  engine.gain.value = 0
  engine.connect(master)

  const rumbleLp = ctx.createBiquadFilter()
  rumbleLp.type = 'lowpass'
  rumbleLp.frequency.value = 160
  const rumbleGain = ctx.createGain()
  rumbleGain.gain.value = 0.55
  loop(ctx, noiseBuffer(ctx, 4, true)).connect(rumbleLp).connect(rumbleGain).connect(engine)

  const droneLp = ctx.createBiquadFilter()
  droneLp.type = 'lowpass'
  droneLp.frequency.value = 260
  const droneGain = ctx.createGain()
  droneGain.gain.value = 0.035
  droneLp.connect(droneGain).connect(engine)
  const drone = [55, 55.4, 110.3].map((f) => {
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    o.connect(droneLp)
    o.start()
    return o
  })

  const whine = ctx.createOscillator()
  whine.type = 'sine'
  whine.frequency.value = 2350
  const whineGain = ctx.createGain()
  whineGain.gain.value = 0
  whine.connect(whineGain).connect(engine)
  whine.start()

  /* ---- Wind over the canopy ---- */
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'bandpass'
  windFilter.frequency.value = 700
  windFilter.Q.value = 0.7
  const wind = ctx.createGain()
  wind.gain.value = 0
  loop(ctx, noiseBuffer(ctx, 3, false)).connect(windFilter).connect(wind).connect(master)

  return { ctx, master, engine, whine, whineGain, drone, wind, windFilter }
}

/** Per-frame: map flight state onto the mix */
function tick() {
  if (!graph || !enabled) return
  const { ctx, engine, whine, whineGain, drone, wind, windFilter } = graph
  const t = ctx.currentTime
  spool = Math.min(1, spool + 1 / 90) // ~1.5 s spool-up at 60 fps

  const speed = Math.min(1, Math.abs(flightState.velocity) / 40)
  const climb = flightState.heroProgress
  // Inside the canopy the engine dominates; outside, the wind takes over
  const inside = 1 - climb * 0.55

  engine.gain.setTargetAtTime(0.5 * inside * spool, t, 0.2)
  whineGain.gain.setTargetAtTime((0.004 + speed * 0.004) * spool, t, 0.3)
  whine.frequency.setTargetAtTime(2200 + spool * 150 + speed * 260, t, 0.4)
  drone.forEach((o, i) => o.frequency.setTargetAtTime([55, 55.4, 110.3][i] * (0.92 + spool * 0.08 + speed * 0.04), t, 0.5))

  // Speed term tuned by measurement: a section fly-over should swell ~6 dB, not a whisper
  wind.gain.setTargetAtTime((0.025 + climb * 0.06 + speed * 0.26) * spool, t, 0.12)
  windFilter.frequency.setTargetAtTime(600 + climb * 300 + speed * 1400, t, 0.15)

  raf = requestAnimationFrame(tick)
}

function onVisibility() {
  if (!graph) return
  if (document.hidden) graph.ctx.suspend()
  else if (enabled) graph.ctx.resume()
}

export const cockpitAudio = {
  /** Must be called from a user gesture the first time */
  async enable() {
    if (enabled) return
    if (!graph) {
      graph = build()
      document.addEventListener('visibilitychange', onVisibility)
    }
    enabled = true
    spool = 0
    await graph.ctx.resume()
    graph.master.gain.setTargetAtTime(MASTER_ON, graph.ctx.currentTime, 0.25)
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {}
  },

  disable() {
    if (!enabled) return
    enabled = false
    cancelAnimationFrame(raf)
    try {
      localStorage.setItem(STORAGE_KEY, '0')
    } catch {}
    if (!graph) return
    const g = graph
    g.master.gain.setTargetAtTime(0, g.ctx.currentTime, 0.18)
    // Suspend once faded so the context costs nothing while off
    setTimeout(() => {
      if (!enabled) g.ctx.suspend()
    }, 900)
  },

  isEnabled: () => enabled,

  /** Previously opted in on this device */
  wasEnabled() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
      return false
    }
  },

  /** Avionics tick for navigation — silent unless sound is on */
  click(kind: 'select' | 'soft' = 'select') {
    if (!graph || !enabled) return
    const { ctx, master } = graph
    const t = ctx.currentTime
    const out = ctx.createGain()
    out.connect(master)

    const blip = ctx.createOscillator()
    blip.type = 'sine'
    blip.frequency.setValueAtTime(kind === 'select' ? 1850 : 1400, t)
    blip.frequency.exponentialRampToValueAtTime(kind === 'select' ? 1250 : 1100, t + 0.05)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t)
    // Loud enough to read clearly over the engine bed (measured: bed peaks ≈0.1)
    env.gain.exponentialRampToValueAtTime(kind === 'select' ? 0.22 : 0.08, t + 0.004)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.07)
    blip.connect(env).connect(out)
    blip.start(t)
    blip.stop(t + 0.08)

    if (kind === 'select') {
      // Mechanical switch body under the tone
      const tick = ctx.createBufferSource()
      tick.buffer = noiseBuffer(ctx, 0.02, false)
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 3000
      const tg = ctx.createGain()
      tg.gain.setValueAtTime(0.06, t)
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.02)
      tick.connect(hp).connect(tg).connect(out)
      tick.start(t)
    }
    setTimeout(() => out.disconnect(), 200)
  },
}
