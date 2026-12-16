import { useEffect, useMemo, useState, type SubmitEvent } from 'react'
import { api, ApiError } from '@/lib/api'
import { readCart, removeFromCart, onCartChange, type CartItem } from '@/lib/cart'

export type CatalogEntry = {
  slug: string
  name: string
  currency: string
  plans: { id: string; name: string; price: number; termText: string; accountsText: string }[]
}

const money = (n: number, c: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).format(n)

export default function Cart({ catalog }: { catalog: CatalogEntry[] }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const sync = () => setItems(readCart())
    sync()
    setReady(true)
    onCartChange(sync)
  }, [])

  const lines = useMemo(
    () =>
      items.flatMap((i) => {
        const p = catalog.find((c) => c.slug === i.product)
        const plan = p?.plans.find((pl) => pl.id === i.plan)
        return p && plan ? [{ product: p, plan }] : []
      }),
    [items, catalog],
  )
  const stale = items.length - lines.length
  const currency = lines[0]?.product.currency ?? 'USD'
  const total = lines.reduce((s, l) => s + l.plan.price, 0)

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const out = await api.checkout(
        String(data.get('email') ?? ''),
        lines.map((l) => ({ product: l.product.slug, plan: l.plan.id })),
      )
      const pending = JSON.stringify({ orderId: out.orderId, accessToken: out.accessToken })
      sessionStorage.setItem('nr-pending-order', pending)
      localStorage.setItem('nr-last-order', pending)
      window.location.assign(out.checkoutUrl)
    } catch (err) {
      setBusy(false)
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  if (!ready) return <p className="text-fg-2">Loading your cart…</p>

  if (lines.length === 0)
    return (
      <div className="panel p-8">
        <p className="text-lg">Your cart is empty.</p>
        <p className="mt-2 text-fg-2">Add a license from a product page.</p>
        <a href="/products/" className="btn btn-primary mt-6">
          Browse the tools
        </a>
      </div>
    )

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <ul className="panel divide-y divide-line">
          {lines.map(({ product, plan }) => (
            <li key={product.slug} className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div>
                <a href={`/products/${product.slug}/`} className="text-lg hover:text-neon">
                  {product.name}
                </a>
                <p className="mt-1 text-sm text-fg-2">
                  {plan.name} · {plan.termText} · {plan.accountsText}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="mono">{money(plan.price, product.currency)}</span>
                <button type="button" className="btn btn-ghost" onClick={() => removeFromCart(product.slug)} aria-label={`Remove ${product.name}`}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
        {stale > 0 && <p className="notice notice-warn mt-4">{stale} item(s) in your cart are no longer for sale and were left out.</p>}
      </div>

      <form onSubmit={submit} className="panel h-fit p-6">
        <div className="kv">
          <span>Subtotal</span>
          <span className="mono text-fg">{money(total, currency)}</span>
        </div>
        <p className="mt-2 text-xs text-fg-muted">VAT or sales tax, where it applies, is added by the payment provider at checkout.</p>

        <label className="label mt-6" htmlFor="cart-email">
          Email for your license keys and downloads
        </label>
        <input id="cart-email" name="email" type="email" required autoComplete="email" className="field" placeholder="you@example.com" />
        <p className="mt-2 text-xs text-fg-muted">This email plus a license key is how you sign in to My purchases. Use one you will keep.</p>

        <fieldset className="mt-6 space-y-3 text-sm text-fg-soft">
          <legend className="sr-only">Confirmations</legend>
          <label className="flex items-start gap-3">
            <input type="checkbox" required className="mt-1 accent-[var(--nr-neon)]" />
            <span>
              I have read the <a className="text-neon underline" href="/legal/terms-of-sale/" target="_blank">terms of sale</a>,{' '}
              <a className="text-neon underline" href="/legal/license-terms/" target="_blank">license terms</a> and{' '}
              <a className="text-neon underline" href="/legal/risk-disclaimer/" target="_blank">risk disclaimer</a>. I understand these tools
              manage trades I open and do not guarantee any outcome.
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" required className="mt-1 accent-[var(--nr-neon)]" />
            <span>
              I ask for the download and license to be delivered immediately, and I understand that this affects my right to withdraw as
              explained in the <a className="text-neon underline" href="/legal/refund-policy/" target="_blank">refund policy</a>.
            </span>
          </label>
        </fieldset>

        <button type="submit" className="btn btn-primary btn-lg mt-6 w-full" disabled={busy}>
          {busy ? 'Opening secure checkout…' : 'Continue to secure payment'}
        </button>
        <p className="mt-3 text-center text-xs text-fg-muted">You’ll pay on the payment provider’s page. Card details never reach this site.</p>
        {error && (
          <p className="mt-4 text-sm text-hot" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  )
}
