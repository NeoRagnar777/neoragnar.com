import type { ComponentType } from 'react'
import { Clock, KeyRound, Network, ScrollText, ShieldCheck, Target } from 'lucide-react'
import { EA_FEATURES } from '@/lib/ea-content'
import type { EAFeature } from '@/lib/ea-content'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { SignalButton } from '@/components/ui/SignalButton'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/components/ui/cn'

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  ShieldCheck,
  Target,
  Clock,
  Network,
  ScrollText,
  KeyRound,
}

/** Maps the accent union to concrete tailwind colour names. */
const ACCENTS: Record<EAFeature['accent'], { text: string; from: string; dot: string; border: string }> = {
  signal: { text: 'text-signal', from: 'from-signal/20', dot: 'bg-signal', border: 'group-hover:border-signal/40' },
  forge: { text: 'text-forge', from: 'from-forge/20', dot: 'bg-forge', border: 'group-hover:border-forge/40' },
  violet: { text: 'text-signal-3', from: 'from-signal-3/20', dot: 'bg-signal-3', border: 'group-hover:border-signal-3/40' },
  ember: { text: 'text-ember', from: 'from-ember/20', dot: 'bg-ember', border: 'group-hover:border-ember/40' },
  gold: { text: 'text-gold', from: 'from-gold/20', dot: 'bg-gold', border: 'group-hover:border-gold/40' },
}

/** Feature bento — mirrors the home-page Forge grid, tuned for the EA. */
export function EAFeatures() {
  return (
    <section id="features" className="relative py-20 md:py-28">
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <SectionHeading
          eyebrow="THE ENGINE"
          title="Built around the {risk}, not the win"
          subtitle="A rules-based execution core wrapped in hard limits. No martingale, no grid roulette, no black box."
          action={
            <SignalButton href="#pricing" size="sm" arrow>
              See pricing
            </SignalButton>
          }
        />

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
          {EA_FEATURES.map((f, i) => {
            const Icon = ICONS[f.icon] ?? ShieldCheck
            const accent = ACCENTS[f.accent]
            return (
              <Reveal key={f.id} delay={i * 0.06} className={cn(f.span ?? 'md:col-span-4')}>
                <article
                  className={cn(
                    'group relative flex h-full min-h-[14rem] flex-col overflow-hidden rounded-3xl border border-stroke bg-surface p-6 transition-all duration-300 hover:-translate-y-1 md:p-8',
                    accent.border,
                  )}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute -inset-px bg-gradient-to-br to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100',
                      accent.from,
                    )}
                  />
                  <div className="halftone pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 [mask-image:radial-gradient(circle_at_top_right,#000,transparent_70%)] group-hover:opacity-[0.04]" />

                  <div className="relative z-10 flex h-full flex-col">
                    <div
                      className={cn(
                        'inline-flex h-12 w-12 items-center justify-center rounded-xl border border-stroke bg-bg',
                        accent.text,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <h3 className="mt-5 font-display text-xl tracking-tight text-text md:text-2xl">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{f.blurb}</p>

                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                      {f.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 rounded-full border border-stroke px-2.5 py-1 font-mono text-[11px] text-faint"
                        >
                          <span className={cn('h-1.5 w-1.5 rounded-full', accent.dot)} />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
