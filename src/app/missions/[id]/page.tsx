import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getMission, missionCode, missions, portfolio } from '@/data/portfolio'
import { Frame, Links, Stats, Tech } from '@/components/sections/MissionsSection'
import { ProjectMedia } from '@/components/ui/ProjectVisual'
import { Reveal, RevealText } from '@/components/ui/Reveal'
import { SoundToggle } from '@/components/hud/SoundToggle'
import { CommandButton } from '@/components/hud/CommandPanel'
import { CaseShutter, TraceLine } from '@/components/ui/CaseFx'
import { DecryptText } from '@/components/ui/DecryptText'

/** Only the missions on file exist — anything else is a 404, not a render */
export const dynamicParams = false

export async function generateStaticParams() {
  return missions.map((m) => ({ id: m.id }))
}

/** First sentence of the brief, kept inside a search snippet */
function summary(text: string) {
  const first = text.split(/(?<=\.)\s/)[0]
  return first.length <= 160 ? first : `${first.slice(0, 157).trimEnd()}…`
}

export async function generateMetadata({ params }: PageProps<'/missions/[id]'>): Promise<Metadata> {
  const { id } = await params
  const p = getMission(id)
  if (!p) return {}
  const title = `${p.title} — ${portfolio.pilot.name}`
  const description = summary(p.description)
  return {
    title,
    description,
    alternates: { canonical: `/missions/${p.id}` },
    openGraph: { title, description, type: 'article', url: `/missions/${p.id}` },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function MissionPage({ params }: PageProps<'/missions/[id]'>) {
  const { id } = await params
  const p = getMission(id)
  if (!p) notFound()

  const code = missionCode(p)
  const i = missions.indexOf(p)
  const prev = missions[(i - 1 + missions.length) % missions.length]
  const next = missions[(i + 1) % missions.length]
  const [name, subtitle] = p.title.split(' — ')

  return (
    <>
      <CaseShutter code={code} title={p.title} />
      <CaseBar code={code} />

      <main id="main" className="relative">
        {/* Dusk band: the same sky the cockpit flies through, without the 3D cost */}
        <header className="case-sky relative pt-[calc(var(--topbar-h)+clamp(3rem,12vh,8rem))] pb-[clamp(3rem,8vh,5rem)]">
          <div className="shell">
            <Reveal delay={0.6} className="flex flex-wrap items-center gap-x-3 gap-y-1 label text-bone-dim mb-8">
              <Link href="/#missions" className="hover:text-bone transition-colors">
                <span className="text-accent">WP 03</span>
                <span className="mx-3 opacity-50">/</span>Mission archive
              </Link>
              <span className="opacity-50">/</span>
              <DecryptText text={code} className="text-bone" />
              {p.date && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="readout">{p.date}</span>
                </>
              )}
            </Reveal>

            <h1 aria-label={p.title} className="display text-bone text-[clamp(3.4rem,11vw,10rem)] max-w-[16ch]">
              <RevealText as="span" text={name} delay={0.55} className="block" />
              {subtitle && (
                <RevealText as="span" text={subtitle} delay={0.7} className="block display-thin text-bone-dim" />
              )}
            </h1>

            <Reveal delay={0.8} as="p" className="mt-10 max-w-[62ch] text-bone text-[clamp(1.05rem,1.4vw,1.25rem)] leading-relaxed">
              {p.description}
            </Reveal>
          </div>
        </header>

        <div className="shell">
          <section aria-labelledby="readouts" className="grid gap-x-12 gap-y-10 lg:grid-cols-12 items-start">
            <Reveal className="lg:col-span-8">
              <Ruler />
              <Frame code={code}>
                <ProjectMedia type={p.visual} video={p.video} poster={p.poster} title={p.title} />
              </Frame>
            </Reveal>
            <div className="lg:col-span-4 flex flex-col gap-9">
              <Reveal>
                <h2 id="readouts" className="label text-mute mb-2">
                  <span className="text-accent">01</span>
                  <span className="mx-3 opacity-50">/</span>Readouts
                </h2>
                <Stats stats={p.stats} />
              </Reveal>
              <Reveal delay={0.05}>
                <Spec label="Stack">
                  <Tech tech={p.tech} />
                </Spec>
              </Reveal>
              {p.links?.length ? (
                <Reveal delay={0.1}>
                  <Spec label="Source">
                    <Links links={p.links} />
                  </Spec>
                </Reveal>
              ) : null}
            </div>
          </section>

          <section aria-labelledby="debrief" className="grid gap-x-12 gap-y-8 py-[clamp(4rem,12vh,8rem)] lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="debrief" className="label text-mute lg:sticky lg:top-[calc(var(--topbar-h)+2rem)]">
                <span className="text-accent">02</span>
                <span className="mx-3 opacity-50">/</span>Debrief
                <span className="ml-3 readout text-bone-dim">{String(p.details.length).padStart(2, '0')} entries</span>
              </h2>
            </div>

            <div className="relative lg:col-span-8">
            <TraceLine />
            <ol className="border-t border-line">
              {p.details.map((d, n) => (
                <Reveal as="li" key={n} delay={Math.min(n, 3) * 0.05} className="grid grid-cols-[3rem_1fr] gap-4 py-7 border-b border-line">
                  <span className="readout text-sm text-accent pt-1" aria-hidden="true">
                    {String(n + 1).padStart(2, '0')}
                  </span>
                  <p className="text-bone leading-relaxed text-[clamp(1rem,1.25vw,1.15rem)] max-w-[60ch]">{d}</p>
                </Reveal>
              ))}
            </ol>
            </div>
          </section>

          <nav aria-label="Other missions" className="grid sm:grid-cols-2 border-t border-line">
            <Sibling p={prev} dir="prev" />
            <Sibling p={next} dir="next" />
          </nav>
        </div>
      </main>

      <footer className="border-t border-line mt-[clamp(3rem,8vh,5rem)]">
        <div className="shell py-8 flex flex-wrap items-center justify-between gap-4 label text-mute">
          <span>Designed & built by {portfolio.pilot.name} · Bhopal, IN</span>
          <Link href="/#missions" className="text-bone link-underline">
            <span aria-hidden="true">←</span> Back to the cockpit
          </Link>
        </div>
      </footer>
    </>
  )
}

/** Measuring-mat scale over the footage: minor ticks every 10px, numbered every 100px */
const Ruler = () => (
  <div aria-hidden="true" className="relative h-5 mb-2 overflow-hidden">
    <div className="ruler absolute inset-x-0 bottom-0 h-[9px]" />
    {Array.from({ length: 16 }, (_, i) => (
      <span key={i} className="absolute top-0 label text-[9px] leading-none text-mute" style={{ left: i * 100 + 4 }}>
        {i * 10}
      </span>
    ))}
  </div>
)

const Spec = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-2">
    <span className="label text-mute">{label}</span>
    {children}
  </div>
)

/** Previous / next mission — the archive reads like a logbook you can page through */
const Sibling = ({ p, dir }: { p: (typeof missions)[number]; dir: 'prev' | 'next' }) => (
  <Link
    href={`/missions/${p.id}`}
    className={`group flex flex-col gap-3 py-10 ${
      dir === 'next' ? 'sm:items-end sm:text-right sm:pl-8 border-t sm:border-t-0 sm:border-l border-line' : 'sm:pr-8'
    }`}
  >
    <span className="label text-mute">
      {dir === 'prev' ? '← Previous' : 'Next'} mission{dir === 'next' && ' →'}
      <span className="mx-3 opacity-50">/</span>
      <span className="text-accent">{missionCode(p)}</span>
    </span>
    <span className="display text-[clamp(1.8rem,3.4vw,3rem)] text-bone group-hover:text-accent transition-colors duration-300">
      {p.title}
    </span>
  </Link>
)

/** Slim top bar: home, archive, sound and résumé — no cockpit instruments here */
const CaseBar = ({ code }: { code: string }) => (
  <header className="fixed top-0 inset-x-0 z-[70]">
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-[calc(var(--topbar-h)+2.5rem)] pointer-events-none bg-gradient-to-b from-ink/85 via-ink/50 to-transparent"
    />
    <div className="relative shell h-[var(--topbar-h)] flex items-center justify-between gap-6">
      <Link href="/" className="flex items-center gap-3 group py-2" aria-label="Home">
        <span className="display text-2xl leading-none text-bone group-hover:text-accent transition-colors">KT</span>
        <span className="label text-mute hidden sm:inline">/ {portfolio.pilot.callsign}</span>
      </Link>
      <span className="label text-mute hidden md:inline" aria-hidden="true">
        Case file <span className="mx-2 opacity-50">/</span>
        <span className="text-bone">{code}</span>
      </span>
      <div className="flex items-center gap-2">
        <CommandButton />
        <SoundToggle />
        <a
          href="/resume-Kshitij.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="label text-bone-dim hover:text-accent transition-colors hidden sm:inline-block py-3 px-2"
        >
          Résumé ↗
        </a>
        <Link href="/#missions" className="label text-bone hover:text-accent transition-colors py-3 px-2">
          <span className="sm:hidden">Missions</span>
          <span className="hidden sm:inline">All missions</span>
        </Link>
      </div>
    </div>
  </header>
)
