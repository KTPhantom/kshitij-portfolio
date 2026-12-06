import Link from 'next/link'
import { missions, missionCode, type Project } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal, CountUp } from '@/components/ui/Reveal'
import { ProjectMedia } from '@/components/ui/ProjectVisual'
import { DecryptText } from '@/components/ui/DecryptText'

/** Viewfinder corners — the frame reads as a targeting pod feed */
export const Frame = ({ children, code }: { children: React.ReactNode; code: string }) => (
  <div className="relative aspect-[16/10] bg-ink-2 border border-line overflow-hidden">
    {children}
    <span aria-hidden="true" className="pointer-events-none absolute inset-3">
      <span className="absolute left-0 top-0 w-4 h-4 border-l border-t border-bone/50" />
      <span className="absolute right-0 top-0 w-4 h-4 border-r border-t border-bone/50" />
      <span className="absolute left-0 bottom-0 w-4 h-4 border-l border-b border-bone/50" />
      <span className="absolute right-0 bottom-0 w-4 h-4 border-r border-b border-bone/50" />
    </span>
    <span aria-hidden="true" className="label absolute left-5 top-5 text-bone/70">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mr-2 align-middle animate-pulse" />
      <DecryptText text={`${code} · live`} />
    </span>
  </div>
)

export const Stats = ({ stats }: { stats: Project['stats'] }) => (
  <dl className="grid grid-cols-3 border-t border-line">
    {stats.map((s, i) => (
      <div key={s.label} className={`min-w-0 flex flex-col-reverse justify-end pt-4 pb-1 ${i ? 'pl-3 sm:pl-4 border-l border-line' : ''}`}>
        <dt className="label text-mute mt-2 normal-case tracking-[0.06em]">{s.label}</dt>
        {/* Figures read big; word readouts ("Injection + redaction") step down so they wrap between words */}
        <dd
          className={`display text-bone ${
            /\d/.test(s.value)
              ? 'text-[clamp(1.2rem,2.6vw,2.4rem)] leading-none [overflow-wrap:anywhere]'
              : 'text-[clamp(1rem,1.5vw,1.35rem)] leading-[1.05] [overflow-wrap:break-word]'
          }`}
        >
          <CountUp value={s.value} />
        </dd>
      </div>
    ))}
  </dl>
)

export const Tech = ({ tech }: { tech: string[] }) => (
  <p className="label text-bone-dim leading-[1.9]">
    {tech.map((t, i) => (
      <span key={t}>
        <span className="whitespace-nowrap">
          {t}
          {i < tech.length - 1 && <span className="ml-2 mr-0.5 text-mute" aria-hidden="true">·</span>}
        </span>{' '}
      </span>
    ))}
  </p>
)

export const Links = ({ links }: { links?: Project['links'] }) =>
  links?.length ? (
    <p className="flex flex-wrap gap-x-6 gap-y-2">
      {links.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="label text-bone link-underline">
          {l.label} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </p>
  ) : null

/** Deep link to the mission's own page — the URL a recruiter can be sent */
const CaseLink = ({ p }: { p: Project }) => (
  <Link href={`/missions/${p.id}`} className="label text-accent link-underline self-start">
    Open case file <span aria-hidden="true">→</span>
    <span className="sr-only">: {p.title}</span>
  </Link>
)

/** Featured mission: wide footage, full brief alongside */
const Featured = ({ p, n }: { p: Project; n: number }) => {
  const code = missionCode(p)
  const flip = n % 2 === 0
  return (
    <article className="grid gap-y-8 gap-x-12 lg:grid-cols-12 items-start" aria-labelledby={`${p.id}-t`}>
      <Reveal className={`lg:col-span-7 ${flip ? 'lg:order-2 lg:col-start-6' : ''}`}>
        <Frame code={code}>
          <ProjectMedia type={p.visual} video={p.video} poster={p.poster} title={p.title} />
        </Frame>
      </Reveal>
      <div className={`lg:col-span-5 flex flex-col gap-7 ${flip ? 'lg:order-1' : ''}`}>
        <Reveal className="flex items-center justify-between label text-mute">
          <span><span className="text-accent">{code}</span> · Featured</span>
          <span className="readout">{p.date}</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h3 id={`${p.id}-t`} className="display text-[clamp(2.6rem,5vw,4.8rem)] text-bone">
            <Link href={`/missions/${p.id}`} className="hover:text-accent transition-colors duration-300">
              {p.title}
            </Link>
          </h3>
        </Reveal>
        <Reveal delay={0.1} as="p" className="text-bone-dim leading-relaxed max-w-[48ch]">{p.description}</Reveal>
        <Reveal delay={0.15}><Stats stats={p.stats} /></Reveal>
        <Reveal delay={0.2} className="flex flex-col gap-4">
          <Tech tech={p.tech} />
          <Links links={p.links} />
        </Reveal>
        <Reveal delay={0.25}>
          <CaseLink p={p} />
        </Reveal>
      </div>
    </article>
  )
}

/** Secondary mission: debrief row */
const Row = ({ p }: { p: Project }) => {
  const code = missionCode(p)
  return (
    <Reveal as="article" className="grid gap-y-6 gap-x-10 py-10 border-b border-line md:grid-cols-12 items-start">
      <div className="md:col-span-4 lg:col-span-3">
        <Frame code={code}>
          <ProjectMedia type={p.visual} video={p.video} poster={p.poster} title={p.title} />
        </Frame>
      </div>
      <div className="md:col-span-8 lg:col-span-5">
        <p className="label text-mute mb-3">
          <span className="text-accent">{code}</span>
          {p.date && (
            <>
              {' · '}
              <span className="readout">{p.date}</span>
            </>
          )}
        </p>
        <h3 className="display text-[clamp(2rem,3.4vw,3rem)] text-bone mb-4">
          <Link href={`/missions/${p.id}`} className="hover:text-accent transition-colors duration-300">
            {p.title}
          </Link>
        </h3>
        <p className="text-bone-dim leading-relaxed text-[0.95rem]">{p.description}</p>
      </div>
      <div className="md:col-span-12 lg:col-span-4 flex flex-col gap-5">
        <Stats stats={p.stats} />
        <Tech tech={p.tech} />
        <Links links={p.links} />
        <CaseLink p={p} />
      </div>
    </Reveal>
  )
}

export const MissionsSection = () => {
  const featured = missions.filter((m) => m.featured)
  const rest = missions.filter((m) => !m.featured)

  return (
    <section id="missions" className="section" aria-labelledby="missions-title">
      <div className="shell">
        <SectionHead
          id="missions"
          index="03"
          label="Mission archive"
          title="Selected missions"
          aside={<span className="readout text-bone-dim">{String(missions.length).padStart(2, '0')} on file</span>}
        />

        <div className="flex flex-col gap-[clamp(5rem,12vh,9rem)]">
          {featured.map((p, i) => (
            <Featured key={p.id} p={p} n={i + 1} />
          ))}
        </div>

        <div className="mt-[clamp(5rem,12vh,9rem)]">
          <Reveal className="label text-mute pb-4 border-b border-line">Further sorties</Reveal>
          {rest.map((p) => (
            <Row key={p.id} p={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
