import { useState } from 'react'
import { Check } from 'lucide-react'
import { EA_PLANS, checkoutHref } from '@/lib/ea-content'
import type { EAPlan } from '@/lib/ea-content'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { SignalButton } from '@/components/ui/SignalButton'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/components/ui/cn'

type Billing = 'monthly' | 'yearly'

function PlanCard({ plan, billing }: { plan: EAPlan; billing: Billing }) {
  return (
    <div className={cn('group/card relative h-full rounded-3xl', plan.highlight && 'md:-mt-3 md:mb-3')}>
      {/* gradient ring on the highlighted plan */}
      {plan.highlight && (
        <span className="accent-gradient animate-gradient absolute -inset-px rounded-3xl bg-[length:200%_200%]" />
      )}

      <article
        className={cn(
          'relative flex h-full flex-col rounded-3xl border bg-surface p-6 md:p-8',
          plan.highlight ? 'border-transparent' : 'border-stroke transition-colors duration-300 hover:border-signal/40',
        )}
      >
        {plan.highlight && (
          <span className="absolute -top-3 right-6 rounded-full bg-bg px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-gold ring-1 ring-gold/50">
            best value
          </span>
        )}

        <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{plan.kicker}</span>
        <h3 className="mt-2 font-display text-2xl tracking-tight text-text">{plan.name}</h3>

        <div className="mt-5 flex items-baseline gap-2">
          <span className={cn('font-display text-5xl tracking-tight', plan.highlight ? 'text-gradient-forge' : 'text-gradient')}>
            {plan.price[billing]}
          </span>
          <span className="font-mono text-sm text-muted">{plan.period[billing]}</span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-faint">{plan.note[billing]}</p>

        <ul className="mt-6 flex flex-col gap-3">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5 text-sm text-muted">
              <Check className={cn('mt-0.5 h-4 w-4 shrink-0', plan.highlight ? 'text-forge' : 'text-signal')} />
              {feat}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-8">
          <SignalButton
            href={checkoutHref(plan, billing)}
            external={checkoutHref(plan, billing).startsWith('http')}
            variant={plan.highlight ? 'solid' : 'outline'}
            arrow
            className="w-full [&>span]:w-full"
          >
            {plan.cta}
          </SignalButton>
        </div>
      </article>
    </div>
  )
}

/**
 * Pricing — a one-time lifetime license next to a subscription with a
 * monthly/yearly billing toggle. Checkout URLs live in ea-content.ts.
 */
export function EAPricing() {
  const [billing, setBilling] = useState<Billing>('monthly')

  return (
    <section id="pricing" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <SectionHeading
          align="center"
          eyebrow="LICENSE"
          title="One payment, or {while it runs}"
          subtitle="Both keys unlock the same build — the full engine, nothing held back. Pick how you want to own it."
        />

        {/* billing toggle (affects the subscription card) */}
        <div className="mt-10 flex justify-center">
          <div className="inline-flex items-center rounded-full border border-stroke bg-surface/60 p-1 font-mono text-xs">
            {(['monthly', 'yearly'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBilling(b)}
                className={cn(
                  'rounded-full px-4 py-1.5 uppercase tracking-[0.15em] transition-colors',
                  billing === b ? 'bg-stroke/60 text-text' : 'text-muted hover:text-text',
                )}
              >
                {b}
                {b === 'yearly' && <span className="ml-1.5 text-forge">−25%</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
          {EA_PLANS.map((plan, i) => (
            <Reveal key={plan.id} delay={i * 0.08}>
              <PlanCard plan={plan} billing={billing} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <p className="mx-auto mt-8 max-w-xl text-center font-mono text-[11px] leading-relaxed text-faint">
            Secure checkout. Licenses are bound to your MT5 account number and delivered by
            email within 24 hours — switching accounts later is a free re-issue.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
