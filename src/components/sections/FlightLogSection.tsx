import { portfolio, type Role } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal } from '@/components/ui/Reveal'

const Entry = ({ log, i }: { log: Role; i: number }) => {
  const active = /present/i.test(log.duration)
  return (
    <Reveal
      as="li"
      delay={i * 0.04}
      className="group grid gap-y-5 gap-x-10 py-10 md:py-12 border-b border-line lg:grid-cols-12"
    >
      <div className="lg:col-span-3 flex lg:flex-col gap-x-4 gap-y-2 items-baseline lg:items-start">
        <span className="readout text-sm text-bone">{log.duration}</span>
        <span className="label text-mute">
          {active ? (
            <span className="text-accent">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mr-2 align-middle" />
              Active
            </span>
          ) : (
            log.location
          )}
        </span>
      </div>
      <div className="lg:col-span-4">
        <h4 className="display text-[clamp(2rem,3.2vw,3rem)] text-bone transition-colors duration-300 group-hover:text-accent">
          {log.role}
        </h4>
        <p className="mt-3 text-bone-dim">
          {log.base}
          {active && <span className="text-mute"> · {log.location}</span>}
        </p>
      </div>
      <ul className="lg:col-span-5 flex flex-col gap-3">
        {log.achievements.map((a, j) => (
          <li key={j} className="grid grid-cols-[1.5rem_1fr] text-bone-dim leading-relaxed text-[0.95rem]">
            <span className="readout text-xs text-mute pt-[0.3rem]" aria-hidden="true">
              {String(j + 1).padStart(2, '0')}
            </span>
            <span>{a}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  )
}

const GROUPS: { kind: Role['kind']; label: string }[] = [
  { kind: 'experience', label: 'Experience' },
  { kind: 'leadership', label: 'Leadership & community' },
]

export const FlightLogSection = () => {
  const logs = portfolio.flight_logs

  return (
    <section id="flight-log" className="section" aria-labelledby="flight-log-title">
      <div className="shell">
        <SectionHead
          id="flight-log"
          index="04"
          label="Flight log"
          title="Hours logged"
          aside={<span className="readout text-bone-dim">{String(logs.length).padStart(2, '0')} entries</span>}
        />

        <div className="flex flex-col gap-[clamp(4rem,9vh,6rem)]">
          {GROUPS.map(({ kind, label }) => {
            const entries = logs.filter((l) => l.kind === kind)
            if (!entries.length) return null
            return (
              <div key={kind}>
                <Reveal className="flex justify-between label text-mute pb-4 border-b border-line">
                  <h3 className="font-[inherit]">{label}</h3>
                  <span className="readout">{String(entries.length).padStart(2, '0')}</span>
                </Reveal>
                <ol>
                  {entries.map((log, i) => (
                    <Entry key={log.id} log={log} i={i} />
                  ))}
                </ol>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
