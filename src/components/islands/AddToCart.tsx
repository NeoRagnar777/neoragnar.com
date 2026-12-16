import { useEffect, useState } from 'react'
import { addToCart, readCart } from '@/lib/cart'

type PlanOption = { id: string; name: string; priceText: string; termText: string; accountsText: string; highlight: boolean }
type Props = { product: string; productName: string; plans: PlanOption[] }

export default function AddToCart({ product, productName, plans }: Props) {
  const initial = plans.find((p) => p.highlight)?.id ?? plans[0]?.id
  const [plan, setPlan] = useState(initial)
  const [inCart, setInCart] = useState<string | null>(null)

  useEffect(() => {
    setInCart(readCart().find((i) => i.product === product)?.plan ?? null)
  }, [product])

  return (
    <div>
      <fieldset>
        <legend className="sr-only">Choose a license for {productName}</legend>
        <div className="grid gap-2">
          {plans.map((p) => (
            <label
              key={p.id}
              className="panel-raised flex cursor-pointer items-start justify-between gap-4 p-4 has-[:checked]:border-neon has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neon"
            >
              <span className="flex items-start gap-3">
                <input type="radio" name={`plan-${product}`} value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} className="mt-1 accent-[var(--nr-neon)]" />
                <span>
                  <span className="block">{p.name}</span>
                  <span className="mt-1 block text-sm text-fg-2">
                    {p.termText} · {p.accountsText}
                  </span>
                </span>
              </span>
              <span className="mono whitespace-nowrap">{p.priceText}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => {
            if (!plan) return
            addToCart({ product, plan })
            setInCart(plan)
          }}
        >
          {inCart === plan ? 'In your cart' : inCart ? 'Switch to this license' : 'Add to cart'}
        </button>
        {inCart && (
          <a href="/cart/" className="btn btn-secondary btn-lg">
            Go to checkout
          </a>
        )}
      </div>
      <p className="mt-3 text-xs text-fg-muted" role="status" aria-live="polite">
        {inCart ? 'Added. One license per product per order.' : 'Prices exclude any VAT or sales tax, which is calculated at checkout.'}
      </p>
    </div>
  )
}
