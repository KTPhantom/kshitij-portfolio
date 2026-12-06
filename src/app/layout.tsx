import type { Metadata, Viewport } from 'next'
import { Archivo, Big_Shoulders, Martian_Mono } from 'next/font/google'
import './globals.css'
import { TargetCursor } from '@/components/ui/TargetCursor'
import { CommandPanel } from '@/components/hud/CommandPanel'

const display = Big_Shoulders({
  variable: '--font-big-shoulders',
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
  // No metric data for this family; the @theme stack falls back to Arial Narrow
  adjustFontFallback: false,
  fallback: ['Arial Narrow', 'sans-serif'],
})

const sans = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
})

const mono = Martian_Mono({
  variable: '--font-martian',
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
})

const title = 'Kshitij Tripathi — Machine learning & full-stack engineer'
const description =
  'Portfolio of Kshitij Tripathi (callsign MavericKT): computer vision, racing telemetry analytics, recommendation engines and full-stack platforms — flown from a fighter cockpit.'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title,
  description,
  authors: [{ name: 'Kshitij Tripathi' }],
  keywords: [
    'Kshitij Tripathi',
    'machine learning engineer',
    'full-stack engineer',
    'computer vision',
    'portfolio',
    'VIT Bhopal',
  ],
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
}

export const viewport: Viewport = {
  themeColor: '#08090b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] btn btn-primary"
        >
          Skip to content
        </a>
        {children}
        <CommandPanel />
        <TargetCursor />
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  )
}
