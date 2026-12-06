import { ImageResponse } from 'next/og'

export const alt = 'Kshitij Tripathi — Machine learning & full-stack engineer'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

/** Social card: dusk horizon band, name in heavy/thin contrast, one accent rule */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          color: '#ece7de',
          background:
            'radial-gradient(900px 260px at 72% 78%, rgba(255,120,60,0.38), transparent 70%), linear-gradient(180deg, #070b18 0%, #142242 52%, #3c3550 74%, #08090b 75%, #08090b 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, letterSpacing: 4, color: '#aaa59c' }}>
          <span style={{ color: '#ff5f1f' }}>CALLSIGN MAVERICKT</span>
          <span>BHOPAL, IN</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 150, fontWeight: 800, lineHeight: 0.9, letterSpacing: -4 }}>KSHITIJ</div>
          <div style={{ fontSize: 150, fontWeight: 300, lineHeight: 0.9, letterSpacing: -4 }}>TRIPATHI</div>
          <div style={{ width: 120, height: 6, background: '#ff5f1f', marginTop: 36 }} />
          <div style={{ fontSize: 32, marginTop: 24, color: '#ece7de' }}>
            Machine learning & full-stack engineer
          </div>
        </div>
      </div>
    ),
    size
  )
}
