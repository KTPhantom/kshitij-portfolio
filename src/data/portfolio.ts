import raw from './portfolio.json'

export interface Stat {
  label: string
  value: string
}

export interface ProjectLink {
  label: string
  href: string
}

export type VisualType = 'telemetry' | 'vision' | 'sensors' | 'graph' | 'candles' | 'code' | 'pipeline' | 'filter'

export interface Project {
  id: string
  title: string
  visual: VisualType
  tech: string[]
  /** Omitted when the master résumé gives no date — never guess one */
  date?: string
  featured: boolean
  description: string
  /** Full résumé bullets for the case page — facts from the master résumé only */
  details: string[]
  stats: Stat[]
  /** Optional screen recording in /public/videos — replaces the live canvas */
  video?: string
  poster?: string
  links?: ProjectLink[]
}

export interface Role {
  id: string
  kind: 'experience' | 'leadership'
  role: string
  base: string
  location: string
  duration: string
  achievements: string[]
}

export interface Certification {
  name: string
  issuer: string
  year: string
}

export interface Portfolio {
  pilot: {
    name: string
    callsign: string
    role: string
    status: string
    tagline: string
    bio: string[]
    contact: { phone: string; email: string; linkedin: string; github: string }
    education: {
      base: string
      /** Compact form for MFDs and spec sheets */
      short: string
      location: string
      degree: string
      duration: string
      cgpa: string
    }
  }
  aircraft_systems: Record<string, string[]>
  mission_archive: Project[]
  flight_logs: Role[]
  certifications: Certification[]
}

export const portfolio = raw as Portfolio

/** Missions in archive order: featured first, then the rest — the M-0X numbering */
export const missions: Project[] = [
  ...portfolio.mission_archive.filter((m) => m.featured),
  ...portfolio.mission_archive.filter((m) => !m.featured),
]

export const missionCode = (p: Project) => `M-${String(missions.indexOf(p) + 1).padStart(2, '0')}`

export const getMission = (id: string) => missions.find((m) => m.id === id)

/** Canonical origin for sitemap and robots; set NEXT_PUBLIC_SITE_URL in production */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

/** Section registry — drives nav, the heading tape and scroll targets */
export const SECTIONS = [
  { id: 'hero', label: 'Cockpit', index: '00' },
  { id: 'dossier', label: 'Dossier', index: '01' },
  { id: 'systems', label: 'Systems', index: '02' },
  { id: 'missions', label: 'Missions', index: '03' },
  { id: 'flight-log', label: 'Flight log', index: '04' },
  { id: 'credentials', label: 'Credentials', index: '05' },
  { id: 'comms', label: 'Comms', index: '06' },
] as const

export type SectionId = (typeof SECTIONS)[number]['id']
