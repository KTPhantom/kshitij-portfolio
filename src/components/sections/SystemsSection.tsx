import { portfolio } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal } from '@/components/ui/Reveal'

/** Stores-management page: each skill group is a hardpoint station */
const STATIONS: { key: string; name: string }[] = [
  { key: 'languages', name: 'Languages' },
  { key: 'data_ml', name: 'Data & ML' },
  { key: 'genai', name: 'GenAI & agents' },
  { key: 'frontend', name: 'Frontend' },
  { key: 'backend', name: 'Backend & APIs' },
  { key: 'databases', name: 'Data stores' },
  { key: 'cloud', name: 'Cloud' },
  { key: 'tools', name: 'Tools & DevOps' },
  { key: 'concepts', name: 'Practice' },
]

export const SystemsSection = () => {
  const systems = portfolio.aircraft_systems
  const total = STATIONS.reduce((n, s) => n + (systems[s.key]?.length ?? 0), 0)

  return (
    <section id="systems" className="section" aria-labelledby="systems-title">
      <div className="shell">
        <SectionHead
          id="systems"
          index="02"
          label="Stores management"
          title="Loadout"
          aside={<span className="readout text-bone-dim">{total} items / {STATIONS.length} stations</span>}
        />

        <ol className="border-t border-line">
          {STATIONS.map((s, i) => {
            const items = systems[s.key] ?? []
            return (
              <Reveal
                as="li"
                key={s.key}
                delay={i * 0.05}
                className="group grid gap-y-3 gap-x-8 py-7 md:py-9 border-b border-line md:grid-cols-12 items-baseline"
              >
                <span className="label text-mute md:col-span-2">
                  <span className="text-accent">STA {String(i + 1).padStart(2, '0')}</span>
                </span>
                <h3 className="display text-[clamp(2rem,3.6vw,3.25rem)] text-bone md:col-span-3 transition-colors duration-300 group-hover:text-accent">
                  {s.name}
                </h3>
                <p className="md:col-span-6 text-[clamp(1.05rem,1.4vw,1.3rem)] leading-relaxed text-bone-dim">
                  {items.map((item, j) => (
                    <span key={item}>
                      {/* Separator glued to its item so no line ever starts with "/" */}
                      <span className="whitespace-nowrap">
                        <span className="text-bone">{item}</span>
                        {j < items.length - 1 && (
                          <span className="ml-2.5 mr-1 text-mute" aria-hidden="true">/</span>
                        )}
                      </span>{' '}
                    </span>
                  ))}
                </p>
                <span className="readout text-sm text-mute md:col-span-1 md:text-right">
                  ×{String(items.length).padStart(2, '0')}
                </span>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
