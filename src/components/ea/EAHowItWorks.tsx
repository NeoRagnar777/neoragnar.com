import { EA_STEPS } from '@/lib/ea-content'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Reveal } from '@/components/ui/Reveal'

/** Three-step deploy path: checkout → delivery → live chart. */
export function EAHowItWorks() {
  return (
    <section id="how-it-works" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <SectionHeading
          eyebrow="DEPLOY"
          title="Checkout to {live chart} in three moves"
          subtitle="No installers, no dashboards to babysit. A file, a key, a chart."
        />

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {EA_STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.08}>
              <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-stroke bg-surface p-6 transition-colors duration-300 hover:border-signal/40 md:p-8">
                <span className="font-display text-5xl tracking-tight text-transparent [-webkit-text-stroke:1px_var(--color-stroke)] transition-colors duration-300 group-hover:[-webkit-text-stroke:1px_var(--color-signal)]">
                  {step.n}
                </span>
                <h3 className="mt-4 font-display text-xl tracking-tight text-text">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
