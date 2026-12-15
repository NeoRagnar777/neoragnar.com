import { motion } from 'framer-motion'
import { EA, EA_SPECS } from '@/lib/ea-content'
import { GlitchText } from '@/components/ui/GlitchText'
import { SignalButton } from '@/components/ui/SignalButton'

/** Hero for the NEO EA product page — same signal language as the home hero. */
export function EAHero() {
  const stagger = (delay: number) => ({
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
  })

  return (
    <section
      id="ea-hero"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-28 text-center"
    >
      {/* eyebrow */}
      <motion.p
        {...stagger(0.1)}
        className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.35em] text-muted"
      >
        <span className="animate-pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-forge" />
        {EA.eyebrow}
      </motion.p>

      {/* product name */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] as const }}
        className="mt-5"
      >
        <GlitchText
          text={EA.name}
          trigger="hover"
          className="glow-text font-display text-6xl leading-[0.9] tracking-tight sm:text-7xl md:text-8xl lg:text-[8rem]"
        />
      </motion.div>

      {/* tagline */}
      <motion.p {...stagger(0.3)} className="mt-6 font-display text-xl italic sm:text-2xl md:text-3xl">
        <span className="text-gradient">{EA.tagline}</span>
      </motion.p>

      {/* version chip row */}
      <motion.p
        {...stagger(0.4)}
        className="mt-3 font-mono text-xs text-muted sm:text-sm"
      >
        <span className="text-forge">{EA.version}</span>
        <span className="mx-2 text-faint">·</span>
        {EA.platform}
        <span className="mx-2 text-faint">·</span>
        {EA.format}
      </motion.p>

      {/* description */}
      <motion.p {...stagger(0.5)} className="mx-auto mt-6 max-w-xl text-sm text-muted md:text-base">
        {EA.description}
      </motion.p>

      {/* CTAs */}
      <motion.div {...stagger(0.6)} className="mt-7 inline-flex gap-3">
        <SignalButton href={EA.primaryCta.href} variant="solid" arrow>
          {EA.primaryCta.label}
        </SignalButton>
        <SignalButton href={EA.secondaryCta.href} variant="outline">
          {EA.secondaryCta.label}
        </SignalButton>
      </motion.div>

      {/* spec strip */}
      <motion.div {...stagger(0.7)} className="mt-14 w-full max-w-3xl">
        <div className="grid grid-cols-2 border-y border-stroke md:grid-cols-4">
          {EA_SPECS.map((s, i) => (
            <div
              key={s.label}
              className={[
                'flex flex-col items-center px-3 py-5 text-center',
                i % 2 !== 0 ? 'border-l border-stroke' : '',
                i >= 2 ? 'border-t border-stroke md:border-t-0' : '',
                i % 4 !== 0 ? 'md:border-l md:border-stroke' : '',
              ].join(' ')}
            >
              <span className="text-gradient font-display text-2xl tracking-tight md:text-3xl">{s.value}</span>
              <span className="mt-1.5 text-xs text-text">{s.label}</span>
              <span className="mt-0.5 font-mono text-[10px] text-muted">{s.sub}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  )
}
