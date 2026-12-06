import { portfolio } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal, CountUp } from '@/components/ui/Reveal'

export const DossierSection = () => {
  const { pilot, mission_archive } = portfolio
  const [lead, ...rest] = pilot.bio

  const METRICS = [
    { value: String(mission_archive.length), label: 'Projects on file', note: 'ML, agents, vision & full-stack' },
    { value: '87%', label: 'Best model accuracy', note: 'FashionAI style classifier' },
    { value: '300+', label: 'Students reached', note: 'GDGC workshops & events' },
    { value: pilot.education.cgpa, label: 'CGPA', note: pilot.education.degree },
  ]

  const spec: [string, string][] = [
    ['Callsign', pilot.callsign],
    ['Role', pilot.role],
    ['Base', `${pilot.education.base}, Bhopal`],
    ['Degree', pilot.education.degree],
    ['Window', pilot.education.duration],
    ['Location', pilot.education.location],
  ]

  return (
    <section id="dossier" className="section" aria-labelledby="dossier-title">
      <div className="shell">
        <SectionHead id="dossier" index="01" label="Pilot dossier" title="Who's flying" />

        <div className="grid gap-y-14 gap-x-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal as="p" className="text-[clamp(1.45rem,2.4vw,2.1rem)] leading-[1.25] text-bone max-w-[30ch]">
              {lead}
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-2 max-w-[46rem]">
              {rest.map((p, i) => (
                <Reveal as="p" key={i} delay={0.08 * (i + 1)} className="text-bone-dim leading-relaxed">
                  {p}
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal className="lg:col-span-4 lg:col-start-9" delay={0.1}>
            <p className="label text-mute mb-4">Spec sheet</p>
            <dl className="border-t border-line">
              {spec.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3 border-b border-line">
                  <dt className="label text-mute pt-[0.2rem]">{k}</dt>
                  <dd className="text-bone text-[0.95rem] leading-snug">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <ul className="mt-[clamp(4rem,10vh,7rem)] grid grid-cols-2 lg:grid-cols-4 border-t border-line">
          {METRICS.map((m, i) => (
            <Reveal
              as="li"
              key={m.label}
              delay={i * 0.07}
              className={`py-7 pr-4 ${i % 2 ? 'pl-5 border-l border-line' : ''} ${i === 2 ? 'lg:pl-5 lg:border-l' : ''} ${i >= 2 ? 'border-t border-line lg:border-t-0' : ''}`}
            >
              <CountUp value={m.value} className="display block text-[clamp(3.2rem,6.5vw,6rem)] text-bone" />
              <span className="label block text-bone mt-3">{m.label}</span>
              <span className="block text-sm text-mute mt-1">{m.note}</span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
