'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { missionCode, missions, portfolio, SECTIONS } from '@/data/portfolio'
import { scrollToSection } from '@/lib/scroll'
import { cockpitAudio } from '@/lib/cockpitAudio'
import { useIsClient } from '@/lib/useMediaQuery'
import { useStore } from '@/store/useStore'

type Group = 'Waypoints' | 'Case files' | 'Comms' | 'Systems'

interface Command {
  id: string
  group: Group
  code: string
  label: string
  hint?: string
  /** Return a confirmation to show before closing; otherwise closes at once */
  run: () => string | void
}

const GROUPS: Group[] = ['Waypoints', 'Case files', 'Comms', 'Systems']
const EASE = [0.16, 1, 0.3, 1] as const

function isTyping(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
}

/**
 * Up-front control: a keyboard command panel (Ctrl/⌘ K or "/") to fly to any
 * waypoint or case file, reach comms, or toggle systems. Number keys 0–6 jump
 * straight to a waypoint on the home page.
 */
export const CommandPanel = () => {
  const open = useStore((s) => s.commandOpen)
  const setOpen = useStore((s) => s.setCommandOpen)
  const pathname = usePathname()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useStore.getState()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!state.commandOpen)
        return
      }
      if (state.commandOpen || isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') {
        e.preventDefault()
        setOpen(true)
        return
      }
      const n = Number(e.key)
      if (/^[0-9]$/.test(e.key) && n < SECTIONS.length && window.location.pathname === '/' && state.isBooted) {
        scrollToSection(SECTIONS[n].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  return <AnimatePresence>{open && <Panel onClose={() => setOpen(false)} onHome={pathname === '/'} />}</AnimatePresence>
}

const Panel = ({ onClose, onHome }: { onClose: () => void; onHome: boolean }) => {
  const router = useRouter()
  const soundOn = useStore((s) => s.soundOn)
  const setSoundOn = useStore((s) => s.setSoundOn)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [notice, setNotice] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  const commands = useMemo<Command[]>(() => {
    const { email, github, linkedin } = portfolio.pilot.contact
    const fly = (id: string) => () => {
      if (onHome) scrollToSection(id)
      else router.push(id === 'hero' ? '/' : `/#${id}`)
    }
    const open = (href: string) => () => void window.open(href, '_blank', 'noopener,noreferrer')
    return [
      ...SECTIONS.map((s, i) => ({
        id: `wp-${s.id}`,
        group: 'Waypoints' as const,
        code: `WP ${s.index}`,
        label: s.label,
        hint: String(i),
        run: fly(s.id),
      })),
      ...missions.map((m) => ({
        id: `m-${m.id}`,
        group: 'Case files' as const,
        code: missionCode(m),
        label: m.title,
        run: () => void router.push(`/missions/${m.id}`),
      })),
      {
        id: 'copy-email',
        group: 'Comms',
        code: 'COM 1',
        label: `Copy email · ${email}`,
        run: () => {
          void navigator.clipboard?.writeText(email)
          return 'Email copied'
        },
      },
      { id: 'write', group: 'Comms', code: 'COM 2', label: 'Write an email', run: () => void (window.location.href = `mailto:${email}`) },
      { id: 'resume', group: 'Comms', code: 'COM 3', label: 'Open résumé (PDF)', run: open('/resume-Kshitij.pdf') },
      { id: 'github', group: 'Comms', code: 'COM 4', label: 'GitHub', run: open(`https://${github}`) },
      { id: 'linkedin', group: 'Comms', code: 'COM 5', label: 'LinkedIn', run: open(`https://${linkedin}`) },
      {
        id: 'sound',
        group: 'Systems',
        code: 'SYS 1',
        label: soundOn ? 'Cockpit sound · turn off' : 'Cockpit sound · turn on',
        run: () => {
          if (soundOn) cockpitAudio.disable()
          else cockpitAudio.enable()
          setSoundOn(!soundOn)
        },
      },
    ]
  }, [onHome, router, soundOn, setSoundOn])

  const q = query.trim().toLowerCase()
  const shown = q
    ? commands.filter((c) => `${c.code} ${c.label} ${c.group}`.toLowerCase().includes(q))
    : commands
  const current = Math.min(active, Math.max(0, shown.length - 1))

  // Focus the field on open; hand focus back to where it was on close
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    input.current?.focus()
    return () => prev?.focus?.()
  }, [])

  // Keep the highlighted row in view while arrowing through a long list
  useEffect(() => {
    list.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [current])

  const run = (c: Command | undefined) => {
    if (!c) return
    cockpitAudio.click()
    const msg = c.run()
    if (msg) {
      setNotice(msg)
      setTimeout(onClose, 900)
    } else onClose()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((current + step + shown.length) % Math.max(1, shown.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(shown[current])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Tab') {
      e.preventDefault()
    }
  }

  let flat = -1
  return (
    <motion.div
      className="fixed inset-0 z-[95] bg-ink/75 backdrop-blur-[3px] flex items-start justify-center px-4 pt-[14vh]"
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.2 }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command panel"
        className="w-[min(40rem,100%)] bg-ink-2 border border-line-strong"
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 8, opacity: 0, transition: { duration: 0.15 } }}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <div className="flex items-center justify-between px-5 pt-4 label text-mute">
          <span>
            <span className="text-accent">UFC</span>
            <span className="mx-3 opacity-50">/</span>Up-front control
          </span>
          <span aria-live="polite" className="text-accent">{notice}</span>
        </div>
        <input
          ref={input}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          placeholder="Fly to a waypoint, open a case file…"
          aria-label="Search commands"
          role="combobox"
          aria-expanded="true"
          aria-controls="ufc-list"
          aria-activedescendant={shown[current] ? `ufc-${shown[current].id}` : undefined}
          className="ufc-input w-full bg-transparent px-5 py-4 text-bone text-lg placeholder:text-mute border-b border-line focus:border-accent transition-colors"
          spellCheck={false}
          autoComplete="off"
        />
        <ul ref={list} id="ufc-list" role="listbox" aria-label="Commands" className="max-h-[min(52vh,28rem)] overflow-y-auto py-2">
          {shown.length === 0 && <li className="px-5 py-6 label text-mute">No match on file</li>}
          {GROUPS.map((g) => {
            const rows = shown.filter((c) => c.group === g)
            if (!rows.length) return null
            return (
              <li key={g} role="group" aria-label={g}>
                <p aria-hidden="true" className="px-5 pt-3 pb-1.5 label text-mute">{g}</p>
                <ul role="presentation">
                  {rows.map((c) => {
                    flat++
                    const i = flat
                    const on = i === current
                    return (
                      <li
                        key={c.id}
                        id={`ufc-${c.id}`}
                        role="option"
                        aria-selected={on}
                        aria-label={`${c.code} ${c.label}`}
                        data-index={i}
                        onPointerMove={() => i !== current && setActive(i)}
                        onClick={() => run(c)}
                        className={`relative flex items-center gap-4 px-5 py-2.5 cursor-pointer ${on ? 'bg-bone/[0.06] text-bone' : 'text-bone-dim'}`}
                      >
                        <span className={`absolute left-0 inset-y-1 w-0.5 ${on ? 'bg-accent' : 'bg-transparent'}`} />
                        <span className="label w-12 shrink-0 text-mute">{c.code}</span>
                        <span className="flex-1 min-w-0 truncate">{c.label}</span>
                        {c.hint && onHome && <kbd className="label text-mute border border-line px-1.5">{c.hint}</kbd>}
                        {on && <span className="label text-accent" aria-hidden="true">↵</span>}
                      </li>
                    )
                  })}
                </ul>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 py-3 border-t border-line label text-mute">
          <span>↑↓ Select</span>
          <span>↵ Go</span>
          <span>Esc Close</span>
          <span className="ml-auto hidden sm:inline">0–6 fly to a waypoint</span>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Header trigger — keeps the panel discoverable for people who don't guess shortcuts */
export const CommandButton = () => {
  const setOpen = useStore((s) => s.setCommandOpen)
  const client = useIsClient()
  const mac = client && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open command panel"
      aria-keyshortcuts="Control+K Meta+K /"
      className="hidden lg:inline-flex items-center gap-2 py-3 px-2 label text-bone-dim hover:text-bone transition-colors cursor-pointer"
    >
      <kbd className="border border-line-strong px-1.5 py-0.5 text-[10px] leading-none">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      Jump
    </button>
  )
}
