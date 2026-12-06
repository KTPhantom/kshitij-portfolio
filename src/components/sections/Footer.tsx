'use client'

import { portfolio } from '@/data/portfolio'
import { scrollToSection } from '@/lib/scroll'

export const Footer = () => {
  const [first, last] = portfolio.pilot.name.toUpperCase().split(' ')

  return (
    <footer className="relative overflow-hidden border-t border-line bg-ink/80 backdrop-blur-[2px]">
      <div className="shell pt-10 pb-6 flex flex-wrap items-center justify-between gap-4 label text-mute">
        <span>Designed & built by {portfolio.pilot.name} · Bhopal, IN</span>
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
          className="text-bone link-underline cursor-pointer"
        >
          Return to base <span aria-hidden="true">↑</span>
        </button>
      </div>
      <p
        aria-hidden="true"
        className="display text-bone/[0.07] whitespace-nowrap text-[18.5vw] leading-[0.78] -mb-[2.4vw] pl-[var(--gutter)] select-none"
      >
        {first} <span className="display-thin">{last}</span>
      </p>
    </footer>
  )
}
