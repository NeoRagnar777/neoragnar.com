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
import { EAPage } from '@/pages/EAPage'
import { EA } from '@/lib/ea-content'

/** Path-based micro-router — the site is static, nginx falls back to index.html. */
const isEAPage = window.location.pathname.replace(/\/+$/, '') === EA.path

function App() {
  const [booting, setBooting] = useState(!isEAPage)
  const handleBootDone = useCallback(() => setBooting(false), [])

  // Lock scroll while the boot sequence runs.
  useEffect(() => {
    document.body.style.overflow = booting ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [booting])

  if (isEAPage) return <EAPage />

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

export default App
