import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronDown,
  Circle,
  ShieldAlert,
} from 'lucide-react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { EaStoreFX } from '@/components/ea/EaStoreFX'
import {
  EA_FAQS,
  EA_FEATURES,
  EA_METRICS,
  EA_PLANS,
  EA_PRODUCT,
  EA_RISK_COPY,
  EA_STEPS,
} from '@/lib/eaContent'

const EASE = [0.22, 1, 0.36, 1] as const

function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

export function EaStorePage() {
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 24, mass: 0.4 })

  return (
    <main className="ea-editorial relative min-h-screen overflow-hidden text-[#f2f1ec]">
      <EaStoreFX />

      <motion.div
        className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-[#a9e8f2]"
        style={{ scaleX: reduceMotion ? 0 : progress }}
        aria-hidden="true"
      />

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#060708]/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:h-20 sm:px-8 lg:px-12" aria-label="RAGNAR navigation">
          <a href="/" className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a9e8f2]">
            <RagnarGlyph className="h-7 w-7 text-[#a9e8f2]" />
            <span className="font-display text-sm font-semibold tracking-[0.18em]">NEORAGNAR</span>
          </a>

          <div className="flex items-center gap-6">
            <a href="#product" className="hidden text-xs text-[#8a8c91] transition-colors hover:text-white sm:block">Product</a>
            <a href="#pricing" className="hidden text-xs text-[#8a8c91] transition-colors hover:text-white sm:block">Pricing</a>
            <a
              href="#pricing"
              className="group inline-flex items-center gap-2 border border-white/25 px-4 py-2.5 text-xs font-semibold transition-colors hover:border-[#a9e8f2] hover:bg-[#a9e8f2] hover:text-[#060708]"
            >
              Choose a license
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </div>
        </nav>
      </header>

      <section id="product" className="relative z-10 min-h-[100svh] border-b border-white/10 px-5 pb-16 pt-28 sm:px-8 sm:pb-20 sm:pt-36 lg:px-12">
        <div className="mx-auto grid min-h-[calc(100svh-9rem)] max-w-[1440px] items-center gap-14 lg:grid-cols-[1.14fr_0.86fr] lg:gap-8">
          <div className="min-w-0">
            <motion.p
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="mb-7 text-xs uppercase tracking-[0.22em] text-[#a9e8f2]"
            >
              Expert Advisor for MetaTrader 5
            </motion.p>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 42 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.08, ease: EASE }}
              className="ea-wordmark font-display text-[clamp(4.4rem,13vw,11.5rem)] font-semibold leading-[0.72] tracking-[-0.075em]"
            >
              RAGNAR
            </motion.h1>

            <motion.div
              initial={reduceMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.1, delay: 0.28, ease: EASE }}
              className="ea-rule-move mt-7 h-px origin-left"
              aria-hidden="true"
            />

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.4, ease: EASE }}
              className="mt-8 grid gap-7 md:grid-cols-[minmax(0,34rem)_auto] md:items-end"
            >
              <div>
                <h2 className="max-w-xl font-display text-2xl leading-tight tracking-[-0.025em] text-white sm:text-3xl">
                  Automation you run on your terminal—not a promise you buy on a landing page.
                </h2>
                <p className="mt-5 max-w-xl text-base leading-7 text-[#9b9da2]">
                  {EA_PRODUCT.description}
                </p>
              </div>

              <a
                href="#pricing"
                className="group inline-flex w-fit items-center gap-3 text-sm font-medium text-white underline decoration-white/30 underline-offset-8 transition-colors hover:text-[#a9e8f2]"
              >
                View licenses
                <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-1" aria-hidden="true" />
              </a>
            </motion.div>

            <motion.dl
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.58 }}
              className="mt-10 grid grid-cols-3 border-y border-white/10"
            >
              {EA_METRICS.map((metric) => (
                <div key={metric.label} className="border-r border-white/10 py-5 pr-3 last:border-r-0 sm:py-6 sm:pr-6">
                  <dt className="text-[10px] uppercase tracking-[0.17em] text-[#777a80]">{metric.label}</dt>
                  <dd className="mt-2 font-display text-lg text-white sm:text-2xl">{metric.value}</dd>
                </div>
              ))}
            </motion.dl>
          </div>

          <RagnarArtifact />
        </div>
      </section>

      <section className="relative z-10 border-b border-white/10 bg-[#f0eee8] px-5 py-8 text-[#0b0c0e] sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-xl font-medium tracking-[-0.02em] sm:text-2xl">Your terminal. Your broker. Your risk.</p>
          <p className="max-w-xl text-sm leading-6 text-[#52545a]">RAGNAR is licensed software. It does not hold funds, manage your brokerage account, or guarantee a result.</p>
        </div>
      </section>

      <section id="capabilities" className="relative z-10 border-b border-white/10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
        <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[0.62fr_1.38fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <p className="text-xs uppercase tracking-[0.2em] text-[#a9e8f2]">What you are buying</p>
            <h2 className="mt-5 max-w-sm font-display text-4xl leading-[0.96] tracking-[-0.045em] sm:text-6xl">A clear product, not a black box.</h2>
            <p className="mt-6 max-w-sm text-sm leading-7 text-[#8f9298]">Every plan states the account allowance, update policy, and support scope before you purchase.</p>
          </Reveal>

          <div className="border-t border-white/15">
            {EA_FEATURES.map((feature, index) => (
              <Reveal key={feature.id} delay={Math.min(index * 0.04, 0.16)}>
                <article className="group grid gap-4 border-b border-white/15 py-7 transition-colors hover:border-[#a9e8f2]/50 sm:grid-cols-[3rem_0.65fr_1fr] sm:gap-7 sm:py-9">
                  <span className="text-xs tabular-nums text-[#686b72]">{String(index + 1).padStart(2, '0')}</span>
                  <h3 className="font-display text-xl tracking-[-0.02em] transition-transform duration-300 group-hover:translate-x-1 sm:text-2xl">{feature.title}</h3>
                  <p className="max-w-xl text-sm leading-7 text-[#8f9298]">{feature.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="deployment" className="relative z-10 border-b border-white/10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <Reveal className="flex flex-col gap-5 border-b border-white/15 pb-10 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="max-w-3xl font-display text-4xl leading-[0.96] tracking-[-0.045em] sm:text-6xl">Purchase to terminal in three steps.</h2>
            <p className="max-w-sm text-sm leading-7 text-[#8f9298]">Direct delivery, documented activation, and setup support.</p>
          </Reveal>

          <ol className="grid lg:grid-cols-3">
            {EA_STEPS.map((step, index) => (
              <Reveal key={step.number} delay={index * 0.08}>
                <li className="min-h-64 border-b border-white/15 py-9 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0">
                  <div className="flex items-center justify-between text-xs text-[#73767d]">
                    <span>{step.number}</span>
                    <Circle className="h-2.5 w-2.5 fill-[#a9e8f2] text-[#a9e8f2]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-12 font-display text-2xl tracking-[-0.025em]">{step.title}</h3>
                  <p className="mt-4 max-w-sm text-sm leading-7 text-[#8f9298]">{step.description}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="pricing" className="relative z-10 border-b border-white/10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <Reveal className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <p className="text-xs uppercase tracking-[0.2em] text-[#a9e8f2]">Licensing</p>
            <h2 className="font-display text-5xl leading-[0.9] tracking-[-0.055em] sm:text-7xl lg:text-8xl">Pay once or stay current.</h2>
          </Reveal>

          <div className="mt-14 grid gap-px bg-white/15 lg:grid-cols-2">
            {EA_PLANS.map((plan, index) => (
              <Reveal key={plan.id} delay={index * 0.08} className="h-full">
                <article className={`flex h-full min-h-[42rem] flex-col p-7 sm:p-10 lg:p-12 ${plan.featured ? 'bg-[#d9f5f7] text-[#08090b]' : 'bg-[#0a0b0d] text-[#f2f1ec]'}`}>
                  <div className="flex items-start justify-between gap-5">
                    <div>
                      <p className={`text-xs uppercase tracking-[0.18em] ${plan.featured ? 'text-[#37636b]' : 'text-[#8d9096]'}`}>
                        {plan.featured ? 'Subscription' : 'One-time'}
                      </p>
                      <h3 className="mt-3 font-display text-3xl tracking-[-0.03em]">{plan.name}</h3>
                    </div>
                    {plan.featured && <span className="border border-black/20 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em]">Most flexible</span>}
                  </div>

                  <div className={`mt-12 border-b pb-9 ${plan.featured ? 'border-black/20' : 'border-white/15'}`}>
                    <span className="font-display text-7xl font-medium tracking-[-0.07em] sm:text-8xl">{plan.price}</span>
                    <span className={`ml-3 text-sm ${plan.featured ? 'text-[#45676d]' : 'text-[#8f9298]'}`}>{plan.cadence}</span>
                  </div>

                  <p className={`mt-8 max-w-md text-sm leading-7 ${plan.featured ? 'text-[#3f5559]' : 'text-[#9b9da2]'}`}>{plan.description}</p>

                  <ul className="mt-9 flex-1 space-y-4">
                    {plan.features.map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-6">
                        <Check className={`mt-1 h-3.5 w-3.5 shrink-0 ${plan.featured ? 'text-[#176878]' : 'text-[#a9e8f2]'}`} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>

                  <div className={`mt-9 border-t pt-6 text-xs leading-6 ${plan.featured ? 'border-black/20 text-[#496167]' : 'border-white/15 text-[#7f8288]'}`}>
                    {plan.licensePolicy}
                  </div>

                  <a
                    href={plan.cta.href}
                    className={`group mt-8 inline-flex min-h-14 items-center justify-between border px-5 text-sm font-semibold transition-colors ${plan.featured ? 'border-[#08090b] bg-[#08090b] text-white hover:bg-transparent hover:text-[#08090b]' : 'border-white/30 hover:border-[#a9e8f2] hover:bg-[#a9e8f2] hover:text-[#08090b]'}`}
                  >
                    {plan.cta.label}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </a>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="relative z-10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
        <div className="mx-auto grid max-w-[1440px] gap-14 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.2em] text-[#a9e8f2]">Before purchasing</p>
            <h2 className="mt-5 max-w-md font-display text-4xl leading-[0.98] tracking-[-0.045em] sm:text-6xl">The terms, in plain language.</h2>
          </Reveal>

          <Reveal className="border-t border-white/15">
            {EA_FAQS.map((faq) => (
              <details key={faq.question} className="group border-b border-white/15">
                <summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg marker:content-none sm:text-xl">
                  {faq.question}
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#777a80] transition-transform duration-300 group-open:rotate-180 group-open:text-[#a9e8f2]" aria-hidden="true" />
                </summary>
                <p className="max-w-2xl pb-7 pr-10 text-sm leading-7 text-[#94979d]">{faq.answer}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </section>

      <aside className="relative z-10 border-y border-white/10 px-5 py-8 sm:px-8 lg:px-12" aria-labelledby="risk-title">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
          <ShieldAlert className="h-5 w-5 shrink-0 text-[#d9b36c]" aria-hidden="true" />
          <div>
            <h2 id="risk-title" className="font-display text-lg">{EA_RISK_COPY.title}</h2>
            <p className="mt-2 max-w-5xl text-xs leading-6 text-[#7e8187]">{EA_RISK_COPY.disclaimer}</p>
          </div>
        </div>
      </aside>

      <footer className="relative z-10 px-5 pb-10 pt-24 sm:px-8 sm:pt-32 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          <Reveal>
            <p className="ea-outline-word select-none font-display text-[clamp(4.5rem,16vw,14rem)] font-semibold leading-[0.75] tracking-[-0.075em]">RAGNAR</p>
          </Reveal>
          <div className="mt-10 flex flex-col gap-6 border-t border-white/15 pt-7 text-xs text-[#767980] sm:flex-row sm:items-center sm:justify-between">
            <p>RAGNAR EA for MetaTrader 5</p>
            <div className="flex gap-6">
              <a href="/" className="transition-colors hover:text-white">NeoRagnar</a>
              <a href="#product" className="transition-colors hover:text-white">Back to top</a>
              <span>© {new Date().getFullYear()}</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}

function RagnarArtifact() {
  const reduceMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 90, damping: 22 })
  const y = useSpring(rawY, { stiffness: 90, damping: 22 })
  const { scrollYProgress } = useScroll()
  const rotate = useTransform(scrollYProgress, [0, 1], [0, reduceMotion ? 0 : 18])

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reduceMotion || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    rawX.set(((event.clientX - rect.left) / rect.width - 0.5) * 14)
    rawY.set(((event.clientY - rect.top) / rect.height - 0.5) * 14)
  }

  const reset = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div
      ref={containerRef}
      initial={reduceMotion ? false : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
      transition={{ duration: 1, delay: 0.26, ease: EASE }}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      className="ea-cut relative mx-auto aspect-[4/5] w-full max-w-[34rem] border border-white/15 bg-[#090a0c]/70"
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between border-b border-white/10 px-5 py-4 text-[10px] uppercase tracking-[0.17em] text-[#777a80]">
        <span>Ragnar / EA</span>
        <span>MetaTrader 5</span>
      </div>

      <motion.div className="absolute inset-[12%] flex items-center justify-center" style={{ x, y, rotate }}>
        <RagnarSeal className="ea-mark-pulse h-full w-full text-[#a9e8f2]" />
      </motion.div>

      <div className="absolute inset-x-5 bottom-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
        <div>
          <p className="text-[#666970]">Format</p>
          <p className="mt-1 text-[#d6d6d2]">{EA_PRODUCT.format}</p>
        </div>
        <div>
          <p className="text-[#666970]">License</p>
          <p className="mt-1 text-[#d6d6d2]">Account-bound</p>
        </div>
      </div>
    </motion.div>
  )
}

function RagnarGlyph({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M8 27V5h9.2c4.4 0 7.1 2.3 7.1 6.1 0 3.2-2 5.3-5.2 6L25 27M8 16h9.4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 3h24v26H4z" stroke="currentColor" strokeWidth="0.5" opacity=".45" />
    </svg>
  )
}

function RagnarSeal({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 500 500" fill="none" className={className} aria-hidden="true">
      <circle cx="250" cy="250" r="198" stroke="currentColor" strokeWidth="0.7" opacity=".25" />
      <circle cx="250" cy="250" r="158" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 10" opacity=".35" />
      <path d="M250 38v76M250 386v76M38 250h76M386 250h76" stroke="currentColor" strokeWidth="0.8" opacity=".35" />
      <path d="M250 76 278 212 424 250 278 288 250 424 222 288 76 250 222 212 250 76Z" stroke="currentColor" strokeWidth="1.2" opacity=".75" />
      <path d="M177 342V158h77c37 0 59 19 59 51 0 26-16 44-43 50l49 83M177 250h79" stroke="currentColor" strokeWidth="7" strokeLinecap="square" />
      <path d="m250 112 16 42 45 4-35 29 11 44-37-24-37 24 11-44-35-29 45-4 16-42Z" stroke="currentColor" strokeWidth="1" opacity=".45" />
      <circle cx="250" cy="250" r="18" fill="currentColor" opacity=".08" />
    </svg>
  )
}
