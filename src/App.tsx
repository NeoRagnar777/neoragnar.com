import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { BackgroundFX } from '@/components/fx/BackgroundFX'
import { BootLoader } from '@/components/BootLoader'
import { Navbar } from '@/components/Navbar'
import { Hero } from '@/components/sections/Hero'
import { Manifesto } from '@/components/sections/Manifesto'
import { Arsenal } from '@/components/sections/Arsenal'
import { Builds } from '@/components/sections/Builds'
import { Stats } from '@/components/sections/Stats'
import { Terminal } from '@/components/sections/Terminal'
import { ContactFooter } from '@/components/sections/ContactFooter'
import { EaStorePage } from '@/components/ea/EaStorePage'

function PortfolioHome() {
  const [booting, setBooting] = useState(true)
  const handleBootDone = useCallback(() => setBooting(false), [])

  // Lock scroll while the boot sequence runs.
  useEffect(() => {
    document.body.style.overflow = booting ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [booting])

  return (
    <>
      <BackgroundFX />

      <AnimatePresence>{booting && <BootLoader key="boot" onComplete={handleBootDone} />}</AnimatePresence>

      <div className="relative z-10">
        <Navbar />
        <main>
          <Hero />
          <Manifesto />
          <Arsenal />
          <Builds />
          <Stats />
          <Terminal />
        </main>
        <ContactFooter />
      </div>
    </>
  )
}

function App() {
  const pathname = window.location.pathname
  const isEaStore = pathname === '/ea' || pathname === '/ea/'

  useEffect(() => {
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')

    if (isEaStore) {
      document.title = 'RAGNAR EA // MetaTrader 5 Expert Advisor'
      description?.setAttribute(
        'content',
        'License RAGNAR EA for MetaTrader 5 with a one-time lifetime payment or a flexible monthly subscription.',
      )
      return
    }

    document.title = 'NeoRagnar // Build Signal'
    description?.setAttribute(
      'content',
      'NeoRagnar — pseudonymous builder. Apps, websites, SaaS, browser extensions, dev tools, automations. Shipped from the shadows.',
    )
  }, [isEaStore])

  if (isEaStore) {
    return <EaStorePage />
  }

  return <PortfolioHome />
}

export default App
