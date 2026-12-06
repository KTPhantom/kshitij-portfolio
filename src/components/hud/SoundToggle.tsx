'use client'

import { useEffect } from 'react'
import { cockpitAudio } from '@/lib/cockpitAudio'
import { useStore } from '@/store/useStore'

/**
 * Header sound switch. Off by default. If the visitor opted in on a previous
 * visit, the switch shows ON and the engine starts on their first click or
 * key press — browsers forbid audio before a gesture, and scrolling with a
 * wheel doesn't count as one.
 */
export const SoundToggle = () => {
  const soundOn = useStore((s) => s.soundOn)
  const setSoundOn = useStore((s) => s.setSoundOn)

  useEffect(() => {
    if (!cockpitAudio.wasEnabled()) return
    setSoundOn(true)
    const start = () => {
      if (useStore.getState().soundOn) cockpitAudio.enable()
      remove()
    }
    const remove = () => {
      window.removeEventListener('pointerdown', start, true)
      window.removeEventListener('keydown', start, true)
    }
    window.addEventListener('pointerdown', start, true)
    window.addEventListener('keydown', start, true)
    return remove
  }, [setSoundOn])

  const toggle = () => {
    if (soundOn) {
      cockpitAudio.disable()
      setSoundOn(false)
    } else {
      cockpitAudio.enable()
      setSoundOn(true)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={soundOn}
      aria-label={soundOn ? 'Mute cockpit sound' : 'Turn on cockpit sound'}
      className="group flex items-center gap-2 py-3 px-2 cursor-pointer label text-bone-dim hover:text-bone transition-colors"
    >
      <span aria-hidden="true" className="flex items-end gap-[2px] h-3">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`sound-bar block w-[2px] origin-bottom ${soundOn ? 'bg-accent is-on' : 'bg-current'}`}
            style={{ height: soundOn ? '100%' : `${[35, 55, 40, 25][i]}%`, animationDelay: `${i * -0.23}s` }}
          />
        ))}
      </span>
      <span className="hidden sm:inline">{soundOn ? 'Sound on' : 'Sound'}</span>
    </button>
  )
}
