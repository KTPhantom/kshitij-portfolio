import { create } from 'zustand'

interface StoreState {
  /** Boot sequence finished and the page is revealed */
  isBooted: boolean
  boot: () => void
  /** WebGL scene compiled and has rendered its first frames */
  sceneReady: boolean
  setSceneReady: () => void
  /** WebGL unavailable — render the CSS sky fallback instead */
  webglFailed: boolean
  setWebglFailed: () => void
  /** Cockpit audio opted in (may be waiting for a gesture to start) */
  soundOn: boolean
  setSoundOn: (on: boolean) => void
  /** Up-front control (command panel) open */
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
}

export const useStore = create<StoreState>((set) => ({
  isBooted: false,
  boot: () => set({ isBooted: true }),
  sceneReady: false,
  setSceneReady: () => set({ sceneReady: true }),
  webglFailed: false,
  setWebglFailed: () => set({ webglFailed: true, sceneReady: true }),
  soundOn: false,
  setSoundOn: (on) => set({ soundOn: on }),
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
}))
