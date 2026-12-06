import { portfolio } from '@/data/portfolio'
import { SectionHead } from '@/components/ui/SectionHead'
import { Reveal } from '@/components/ui/Reveal'

export const CredentialsSection = () => {
  const { certifications, pilot } = portfolio
  const edu = pilot.education

  return (
    <section id="credentials" className="section" aria-labelledby="credentials-title">
      <div className="shell">
        <SectionHead id="credentials" index="05" label="Qualifications" title="Rated & certified" />

        <div className="grid gap-y-14 gap-x-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="label text-mute mb-4">Training base</p>
            <div className="border-t border-line pt-6">
              <h3 className="display text-[clamp(2.2rem,3.6vw,3.4rem)] text-bone">{edu.base}</h3>
              <p className="mt-4 text-bone-dim">{edu.degree}</p>
              <dl className="mt-8 grid grid-cols-2 border-t border-line">
                <div className="pt-4">
                  <dt className="label text-mute">Window</dt>
                  <dd className="readout text-bone mt-2 text-sm">{edu.duration}</dd>
                </div>
                <div className="pt-4 pl-4 border-l border-line">
                  <dt className="label text-mute">CGPA</dt>
                  <dd className="display text-bone mt-1 text-[2.4rem] leading-none">{edu.cgpa}</dd>
                </div>
              </dl>
            </div>
          </Reveal>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal className="label text-mute mb-4">Certifications</Reveal>
            <ul className="border-t border-line">
              {certifications.map((c, i) => (
                <Reveal
                  as="li"
                  key={c.name}
                  delay={i * 0.06}
                  className="grid grid-cols-[3.5rem_1fr] gap-x-4 py-6 border-b border-line"
                >
                  <span className="readout text-sm text-accent pt-1">{c.year}</span>
                  <span>
                    <span className="block text-bone text-lg leading-snug">{c.name}</span>
                    <span className="label text-mute block mt-2">{c.issuer}</span>
                  </span>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
