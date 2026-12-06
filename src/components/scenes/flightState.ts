/**
 * Mutable flight telemetry shared between DOM scroll handlers, the DOM HUD
 * and the R3F render loop. Deliberately NOT React state: it changes every
 * frame and must never trigger re-renders. Read it in useFrame / rAF only.
 */
export const flightState = {
  /** 0..1 across the whole document */
  progress: 0,
  /** 0..1 across the hero's pinned run — drives the cockpit exit */
  heroProgress: 0,
  /** Continuous section index: 0 = hero … 6 = comms */
  section: 0,
  /** Smoothed scroll velocity in px/frame, signed */
  velocity: 0,
  /** Aircraft heading in degrees, derived from section */
  heading: 0,
  /** Aircraft bank / pitch in radians — written by the scene, read by the HUD */
  bank: 0,
  pitch: 0,
  /** Pointer in -1..1, written by the DOM, eased in the scene */
  pointerX: 0,
  pointerY: 0,
  /** Coarse pointer (touch) — disables head parallax */
  touch: false,
}

/** Degrees of heading change between consecutive sections */
export const HEADING_PER_SECTION = 28
