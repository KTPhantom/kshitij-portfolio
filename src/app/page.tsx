import { FlightDeck } from '@/components/scenes/FlightDeck'
import { FlightHUD } from '@/components/hud/FlightHUD'
import { BootScreen } from '@/components/ui/BootScreen'
import { SmoothScroll } from '@/components/ui/SmoothScroll'
import { HashLanding } from '@/components/ui/HashLanding'
import { HeroSection } from '@/components/sections/HeroSection'
import { DossierSection } from '@/components/sections/DossierSection'
import { SystemsSection } from '@/components/sections/SystemsSection'
import { MissionsSection } from '@/components/sections/MissionsSection'
import { FlightLogSection } from '@/components/sections/FlightLogSection'
import { CredentialsSection } from '@/components/sections/CredentialsSection'
import { CommsSection } from '@/components/sections/CommsSection'
import { Footer } from '@/components/sections/Footer'

/**
 * Layering, back to front:
 *   FlightDeck (fixed WebGL world + cockpit, z-0)
 *   content (z-10) — sections are server components; only islands hydrate
 *   FlightHUD (fixed instrument chrome, z-40)
 *   BootScreen (preflight overlay, z-80)
 */
export default function Home() {
  return (
    <>
      <SmoothScroll />
      <HashLanding />
      <BootScreen />
      <FlightDeck />
      <FlightHUD />

      <main id="main" className="relative z-10">
        <HeroSection />
        <DossierSection />
        <SystemsSection />
        <MissionsSection />
        <FlightLogSection />
        <CredentialsSection />
        <CommsSection />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </>
  )
}
