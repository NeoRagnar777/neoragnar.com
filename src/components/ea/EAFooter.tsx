import { ArrowUp, TriangleAlert } from 'lucide-react'
import { CONTACT, DOMAIN, HANDLE, HANDLE_FULL } from '@/lib/content'
import { EA_DISCLAIMER } from '@/lib/ea-content'
import { SignalButton } from '@/components/ui/SignalButton'

/** EA-page footer: final CTA, risk disclaimer, slim footer bar. */
export function EAFooter() {
  return (
    <footer id="contact" className="relative overflow-hidden pb-10 pt-20 md:pt-28">
      {/* final CTA */}
      <div className="relative z-10 mx-auto max-w-2xl px-6 text-center md:px-10">
        <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-signal">
          // STILL DECIDING?
        </span>
        <h2 className="mt-5 font-display text-3xl leading-[1.05] tracking-tight text-text md:text-5xl">
          Ask for a demo build. Test it where it costs nothing.
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-muted md:text-base">
          One email gets you a demo-account build and the set files — prove it on your
          broker before a single dollar moves.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <SignalButton
            href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('NEO EA — demo build request')}`}
            variant="solid"
            arrow
          >
            Request demo build
          </SignalButton>
          <SignalButton href="#pricing" variant="outline">
            Back to pricing
          </SignalButton>
        </div>
      </div>

      {/* risk disclaimer */}
      <div className="relative z-10 mx-auto mt-16 max-w-[1200px] px-6 md:px-10">
        <div className="rounded-2xl border border-stroke bg-surface/50 p-5 md:p-6">
          <p className="flex items-start gap-3 font-mono text-[11px] leading-relaxed text-faint">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
            <span>
              <span className="text-muted">RISK DISCLOSURE — </span>
              {EA_DISCLAIMER}
            </span>
          </p>
        </div>
      </div>

      {/* footer bar */}
      <div className="relative z-10 mx-auto mt-12 max-w-[1200px] px-6 md:px-10">
        <div className="border-t border-stroke pt-6">
          <div className="flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
            <p className="font-mono text-xs text-faint">
              © {new Date().getFullYear()} {HANDLE} — pseudonymous by design
            </p>
            <p className="font-mono text-xs text-faint">
              {HANDLE_FULL} · {DOMAIN} · <a href="/" className="transition-colors hover:text-signal">main signal</a>
            </p>
            <a
              href="#ea-hero"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-muted transition-colors hover:text-signal"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              back to top
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
