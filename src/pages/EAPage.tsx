import { useEffect } from 'react'
import { BackgroundFX } from '@/components/fx/BackgroundFX'
import { Navbar } from '@/components/Navbar'
import { EAHero } from '@/components/ea/EAHero'
import { EAFeatures } from '@/components/ea/EAFeatures'
import { EAHowItWorks } from '@/components/ea/EAHowItWorks'
import { EAPricing } from '@/components/ea/EAPricing'
import { EAFaq } from '@/components/ea/EAFaq'
import { EAFooter } from '@/components/ea/EAFooter'
import { EA, EA_NAV_LINKS } from '@/lib/ea-content'

/** NEO EA product page, served at /ea. No boot sequence — straight to the pitch. */
export function EAPage() {
  useEffect(() => {
    const previous = document.title
    document.title = `${EA.name} — ${EA.platform} Expert Advisor // NeoRagnar`
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <>
      <BackgroundFX />
      <div className="relative z-10">
        <Navbar
          links={EA_NAV_LINKS}
          homeHref="/"
          cta={{ label: 'Get NEO EA', href: '#pricing' }}
        />
        <main>
          <EAHero />
          <EAFeatures />
          <EAHowItWorks />
          <EAPricing />
          <EAFaq />
        </main>
        <EAFooter />
      </div>
    </>
  )
}
