import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { EA_FAQ } from '@/lib/ea-content'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/components/ui/cn'

/** FAQ accordion — one open item at a time. */
export function EAFaq() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-[860px] px-6 md:px-10">
        <SectionHeading
          align="center"
          eyebrow="INTEL"
          title="Questions, {answered}"
        />

        <div className="mt-12 flex flex-col gap-3">
          {EA_FAQ.map((item, i) => {
            const isOpen = open === i
            return (
              <Reveal key={item.q} delay={i * 0.04}>
                <div
                  className={cn(
                    'overflow-hidden rounded-2xl border bg-surface transition-colors duration-300',
                    isOpen ? 'border-signal/40' : 'border-stroke hover:border-signal/25',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left md:px-6"
                  >
                    <span className="font-display text-base tracking-tight text-text md:text-lg">{item.q}</span>
                    <Plus
                      className={cn(
                        'h-4 w-4 shrink-0 text-muted transition-transform duration-300',
                        isOpen && 'rotate-45 text-signal',
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="px-5 pb-5 text-sm leading-relaxed text-muted md:px-6">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
