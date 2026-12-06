import { ImageResponse } from 'next/og'
import { getMission, missionCode, missions, portfolio } from '@/data/portfolio'

export const alt = 'Mission case file — Kshitij Tripathi'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Per-mission social card: same dusk band as the site card, mission title as the headline */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = getMission(id) ?? missions[0]
  const [name, subtitle] = p.title.split(' — ')
  const headline = p.stats[0]

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 72px',
          color: '#ece7de',
          background:
            'radial-gradient(900px 260px at 78% 100%, rgba(255,120,60,0.30), transparent 70%), linear-gradient(180deg, #070b18 0%, #121d38 60%, #2a2a40 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, letterSpacing: 4, color: '#aaa59c' }}>
          <span style={{ color: '#ff5f1f' }}>CASE FILE · {missionCode(p)}</span>
          <span>{p.date ? p.date.toUpperCase() : 'MISSION ARCHIVE'}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: name.length > 22 ? 84 : 112, fontWeight: 800, lineHeight: 0.95, letterSpacing: -3 }}>
            {name.toUpperCase()}
          </div>
          {subtitle && (
            <div style={{ fontSize: 56, fontWeight: 300, lineHeight: 1.05, color: '#aaa59c', marginTop: 8 }}>{subtitle}</div>
          )}
          <div style={{ width: 120, height: 6, background: '#ff5f1f', marginTop: 32 }} />
          <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 24, fontSize: 30 }}>
            <span style={{ fontWeight: 800, color: '#ece7de', marginRight: 16 }}>{headline.value}</span>
            <span style={{ color: '#aaa59c' }}>{headline.label}</span>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: '#86817a' }}>
          <span>{portfolio.pilot.name}</span>
          <span>{p.tech.slice(0, 4).join(' · ')}</span>
        </div>
      </div>
    ),
    size
  )
}
