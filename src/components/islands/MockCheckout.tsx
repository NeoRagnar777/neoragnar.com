import { useState } from 'react'
import { api, ApiError } from '@/lib/api'

/* The pretend payment page used by the "mock" provider. It exists so the
   whole flow can be tried locally without any payment account. */
export default function MockCheckout() {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
  const order = params.get('order') ?? ''
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function go(outcome: 'paid' | 'cancel') {
    setBusy(true)
    setError('')
    try {
      await api.mockComplete(order, outcome)
      if (outcome === 'cancel') return location.assign('/checkout/cancelled/')
      const pending = sessionStorage.getItem('nr-pending-order')
      const p = pending ? JSON.parse(pending) : null
      location.assign(p ? `/checkout/success/#order=${p.orderId}&t=${p.accessToken}` : '/checkout/success/')
    } catch (err) {
      setBusy(false)
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  return (
    <div className="panel placeholder-stripe max-w-lg p-6">
      <p className="mono text-sm text-warn">TEST CHECKOUT — NO REAL PAYMENT</p>
      <p className="mt-3 text-fg-soft">
        This page stands in for the payment provider. “Pay” sends a signed test webhook to the store API, exactly like a real provider
        would.
      </p>
      <p className="mono mt-3 text-xs text-fg-muted">order {order || '—'}</p>
      <div className="mt-6 flex gap-3">
        <button type="button" className="btn btn-primary" disabled={busy || !order} onClick={() => go('paid')}>
          Pay (test)
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy || !order} onClick={() => go('cancel')}>
          Cancel
        </button>
      </div>
      {error && <p className="mt-4 text-sm text-hot" role="alert">{error}</p>}
    </div>
  )
}
