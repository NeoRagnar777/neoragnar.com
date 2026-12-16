import { useEffect, useState } from 'react'
import { api, ApiError, downloadHref, type OrderView } from '@/lib/api'
import { clearCart } from '@/lib/cart'

function readPending(): { orderId: string; accessToken: string } | null {
  const h = new URLSearchParams(location.hash.slice(1))
  const fromHash = h.get('order') && h.get('t') ? { orderId: h.get('order')!, accessToken: h.get('t')! } : null
  if (fromHash) {
    sessionStorage.setItem('nr-pending-order', JSON.stringify(fromHash))
    history.replaceState(null, '', location.pathname) // keep the token out of the address bar
    return fromHash
  }
  for (const store of [sessionStorage, localStorage]) {
    try {
      const v = JSON.parse(store.getItem(store === sessionStorage ? 'nr-pending-order' : 'nr-last-order') ?? 'null')
      if (v?.orderId && v?.accessToken) return v
    } catch {
      /* ignore */
    }
  }
  return null
}

const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`)

export default function OrderStatus() {
  const [order, setOrder] = useState<OrderView | null>(null)
  const [state, setState] = useState<'loading' | 'waiting' | 'paid' | 'missing' | 'error' | 'slow'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const pending = readPending()
    if (!pending) return setState('missing')
    let tries = 0
    let timer: number
    const poll = async () => {
      try {
        const o = await api.order(pending.orderId, pending.accessToken)
        setOrder(o)
        if (o.status === 'paid') {
          setState('paid')
          clearCart()
          return
        }
        setState(o.status === 'pending' ? 'waiting' : 'error')
        if (o.status !== 'pending') setMessage(`This order is ${o.status}.`)
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return setState('missing')
      }
      tries++
      if (tries > 40) return setState('slow')
      timer = window.setTimeout(poll, tries < 10 ? 1500 : 4000)
    }
    poll()
    return () => clearTimeout(timer)
  }, [])

  if (state === 'loading') return <p className="text-fg-2" role="status">Checking your order…</p>
  if (state === 'missing')
    return (
      <div className="notice notice-warn">
        We couldn’t find an order in this browser. If you paid, your license keys are on their way by email — then sign in on{' '}
        <a href="/purchases/" className="text-neon underline">My purchases</a> with that email and a key.
      </div>
    )
  if (state === 'waiting' || state === 'slow')
    return (
      <div className="panel p-6" role="status" aria-live="polite">
        <p className="mono text-sm text-neon">
          <span className="caret">WAITING FOR PAYMENT CONFIRMATION</span>
        </p>
        <p className="mt-3 text-fg-2">
          {state === 'slow'
            ? 'This is taking longer than usual. Some payment methods confirm later; your keys will be emailed as soon as the payment is confirmed. You can close this page.'
            : 'The payment provider is confirming your payment. This usually takes a few seconds.'}
        </p>
        {order && <p className="mono mt-4 text-xs text-fg-muted">Order {order.id}</p>}
      </div>
    )
  if (state === 'error') return <p className="notice notice-hot">{message} Contact support with order {order?.id}.</p>

  return (
    <div className="space-y-6">
      <div className="notice notice-neon" role="status">
        Payment confirmed for order <span className="mono">{order!.id}</span>. The same keys were emailed to {order!.email}.
      </div>
      {order!.licenses.map((l) => (
        <div key={l.id} className="panel p-6">
          <h2 className="text-xl">{l.productName}</h2>
          <p className="mt-1 text-sm text-fg-2">
            {l.expiresAt ? `Valid until ${l.expiresAt.slice(0, 10)}` : 'Lifetime license'} · {l.maxLive} live account(s) ·{' '}
            {l.maxDemo < 0 ? 'unlimited' : l.maxDemo} demo
          </p>
          <p className="label mt-5">License key</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="mono rounded-lg border border-line-muted bg-raised px-3 py-2 text-fg">{l.key}</code>
            <button type="button" className="btn btn-secondary" onClick={() => navigator.clipboard?.writeText(l.key)}>
              Copy
            </button>
          </div>
          <p className="label mt-5">Downloads</p>
          {l.downloads.length ? (
            <ul className="space-y-2">
              {l.downloads.map((f) => (
                <li key={f.url}>
                  <a href={downloadHref(f.url)} className="text-neon underline">
                    {f.name}
                  </a>{' '}
                  <span className="text-sm text-fg-muted">
                    v{f.version} · {size(f.size)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-2">Files are being prepared — they will appear on My purchases.</p>
          )}
        </div>
      ))}
      <ol className="panel space-y-3 p-6 text-fg-soft">
        <li>
          <span className="mono text-neon">01</span> Install the file —{' '}
          <a className="text-neon underline" href="/learn/install-an-expert-advisor-in-mt5/">step-by-step guide</a>.
        </li>
        <li>
          <span className="mono text-neon">02</span> Add this site’s address under Tools → Options → Expert Advisors → Allow WebRequest.
        </li>
        <li>
          <span className="mono text-neon">03</span> Enter your key in the tool’s inputs. Your account binds on first run, or bind it on{' '}
          <a className="text-neon underline" href="/purchases/">My purchases</a>.
        </li>
      </ol>
    </div>
  )
}
