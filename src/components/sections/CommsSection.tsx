'use client'

import { useState } from 'react'
import { portfolio } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal } from '@/components/ui/Reveal'

export const CommsSection = () => {
  const { contact } = portfolio.pilot
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${contact.email}`
    }
  }

  const channels = [
    { label: 'LinkedIn', value: 'kshitij-tripathi', href: `https://${contact.linkedin}` },
    { label: 'GitHub', value: contact.github.replace('github.com/', '@'), href: `https://${contact.github}` },
    { label: 'Phone', value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, '')}` },
    { label: 'Résumé', value: 'PDF, 1 page', href: '/resume-Kshitij.pdf' },
  ]

  return (
    <section id="comms" className="section pb-[clamp(4rem,10vh,7rem)]" aria-labelledby="comms-title">
      <div className="shell">
        <SectionHead
          id="comms"
          index="06"
          label="Comms"
          title="Open a channel"
          aside={
            <span className="readout text-bone-dim">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mr-2 align-middle animate-pulse" />
              Open to internships & full-time · 2027
            </span>
          }
        />

        <Reveal>
          <p className="text-bone-dim text-lg max-w-[44ch] mb-8">
            Building something with machine learning, vision or a product that needs both ends wired together? Send
            the brief.
          </p>
          <a
            href={`mailto:${contact.email}`}
            className="group block display text-bone normal-case break-all text-[clamp(2.1rem,7.4vw,7.5rem)] leading-[0.95] transition-colors duration-300 hover:text-accent"
          >
            {contact.email}
            <span aria-hidden="true" className="inline-block ml-3 transition-transform duration-500 ease-out-expo group-hover:translate-x-2 group-hover:-translate-y-2">
              ↗
            </span>
          </a>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={`mailto:${contact.email}`} className="btn btn-primary">
              Write an email <span aria-hidden="true">→</span>
            </a>
            <button type="button" onClick={copy} className="btn text-bone">
              {copied ? 'Copied to clipboard' : 'Copy address'}
            </button>
            <span className="sr-only" aria-live="polite">{copied ? 'Email address copied' : ''}</span>
          </div>
        </Reveal>

        <ul className="mt-[clamp(4rem,10vh,7rem)] grid sm:grid-cols-2 lg:grid-cols-4 border-t border-line">
          {channels.map((c, i) => (
            <Reveal as="li" key={c.label} delay={i * 0.05} className="border-b border-line sm:[&:nth-child(odd)]:border-r lg:border-r lg:last:border-r-0">
              <a
                href={c.href}
                target={c.href.startsWith('http') || c.href.endsWith('.pdf') ? '_blank' : undefined}
                rel="noreferrer"
                className="group flex items-end justify-between gap-4 py-6 sm:px-5 lg:first:pl-0 h-full transition-colors hover:bg-bone/[0.03]"
              >
                <span>
                  <span className="label text-mute block mb-2">{c.label}</span>
                  <span className="text-bone text-lg">{c.value}</span>
                </span>
                <span aria-hidden="true" className="text-bone-dim transition-all duration-300 group-hover:text-accent group-hover:-translate-y-1">↗</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
