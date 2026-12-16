import { useEffect, useState, type SubmitEvent } from 'react'
import { api, ApiError, downloadHref, type LicenseView } from '@/lib/api'

type Creds = { email: string; key: string }
const SESSION = 'nr-purchases-session'
const date = (s: string | null) => (s ? s.slice(0, 10) : '—')
const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`)

export default function ManageLicenses() {
  const [creds, setCreds] = useState<Creds | null>(null)
  const [licenses, setLicenses] = useState<LicenseView[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load(c: Creds) {
    setBusy(true)
    setError('')
    try {
      const out = await api.lookup(c.email, c.key)
      setLicenses(out.licenses)
      setCreds(c)
      sessionStorage.setItem(SESSION, JSON.stringify(c))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
      sessionStorage.removeItem(SESSION)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SESSION) ?? 'null')
      if (saved?.email && saved?.key) load(saved)
    } catch {
      /* ignore */
    }
  }, [])

  function signIn(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    load({ email: String(d.get('email') ?? ''), key: String(d.get('key') ?? '') })
  }

  async function act(fn: () => Promise<{ license: LicenseView }>, ok: string) {
    setError('')
    setNotice('')
    try {
      const { license } = await fn()
      setLicenses((ls) => ls.map((l) => (l.id === license.id ? license : l)))
      setNotice(ok)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  async function certificate(l: LicenseView) {
    setError('')
    try {
      // Certificates are issued per license, so sign the request with that license's own key.
      const { certificate } = await api.certificate(creds!.email, l.key)
      const blob = new Blob([certificate + '\n'], { type: 'text/plain' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${l.product}-${l.id}.lic`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  if (!creds)
    return (
      <form onSubmit={signIn} className="panel max-w-lg space-y-4 p-6">
        <div>
          <label className="label" htmlFor="pl-email">Order email</label>
          <input id="pl-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="pl-key">One of your license keys</label>
          <input id="pl-key" name="key" required autoComplete="off" spellCheck={false} placeholder="NR-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" className="field mono" />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Checking…' : 'Show my licenses'}
        </button>
        {error && <p className="text-sm text-hot" role="alert">{error}</p>}
        <p className="text-xs text-fg-muted">Lost your key? It is in the email sent after purchase. Still stuck? Use the support form with your order number.</p>
      </form>
    )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-fg-2">
          Signed in as <span className="text-fg">{creds.email}</span>
        </p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            sessionStorage.removeItem(SESSION)
            setCreds(null)
            setLicenses([])
          }}
        >
          Sign out
        </button>
      </div>
      <div aria-live="polite">
        {notice && <p className="notice notice-neon">{notice}</p>}
        {error && <p className="notice notice-hot" role="alert">{error}</p>}
      </div>

      {licenses.map((l) => {
        const live = l.accounts.filter((a) => a.kind === 'live')
        const demo = l.accounts.filter((a) => a.kind === 'demo')
        return (
          <section key={l.id} className="panel p-6" aria-labelledby={`lic-${l.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id={`lic-${l.id}`} className="text-xl">{l.productName}</h2>
              <span className={`chip ${l.status === 'active' ? 'chip-safe' : 'chip-hot'}`}>{l.status}</span>
            </div>
            <p className="mono mt-2 text-sm text-fg-2">{l.key}</p>
            <dl className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
              <div className="kv"><dt>License</dt><dd>{l.expiresAt ? `until ${date(l.expiresAt)}` : 'lifetime'}</dd></div>
              <div className="kv"><dt>Updates</dt><dd>{l.updatesUntil ? `until ${date(l.updatesUntil)}` : 'while valid'}</dd></div>
              <div className="kv"><dt>Live accounts</dt><dd>{live.length} of {l.maxLive}</dd></div>
              <div className="kv"><dt>Demo accounts</dt><dd>{demo.length} of {l.maxDemo < 0 ? 'unlimited' : l.maxDemo}</dd></div>
              <div className="kv">
                <dt>Account changes</dt>
                <dd>{l.changes.limit - l.changes.used} of {l.changes.limit} left{l.changes.resetsAt ? ` (one frees up ${date(l.changes.resetsAt)})` : ''}</dd>
              </div>
            </dl>

            <h3 className="label mt-6">Bound MT5 accounts</h3>
            {l.accounts.length ? (
              <ul className="divide-y divide-line rounded-lg border border-line">
                {l.accounts.map((a) => (
                  <li key={a.account} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span>
                      <span className="mono text-fg">{a.account}</span> <span className="chip ml-2">{a.kind}</span>
                      <span className="ml-2 text-fg-muted">{a.server ?? ''}</span>
                      <span className="block text-xs text-fg-muted">last check {date(a.lastSeen)}</span>
                    </span>
                    {l.status === 'active' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          if (confirm(`Release account ${a.account}? This uses one of your account changes.`))
                            act(() => api.release(creds.email, l.key, a.account), `Account ${a.account} released.`)
                        }}
                      >
                        Release
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-2">None yet. The first account binds automatically when the tool runs, or bind one here.</p>
            )}

            {l.status === 'active' && (
              <form
                className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr_auto]"
                onSubmit={(e) => {
                  e.preventDefault()
                  const d = new FormData(e.currentTarget)
                  const account = String(d.get('account') ?? '').trim()
                  act(
                    () => api.bind(creds.email, l.key, account, d.get('kind') === 'demo' ? 'demo' : 'live', String(d.get('server') ?? '')),
                    `Account ${account} bound.`,
                  )
                  e.currentTarget.reset()
                }}
              >
                <label className="sr-only" htmlFor={`acc-${l.id}`}>MT5 account number</label>
                <input id={`acc-${l.id}`} name="account" inputMode="numeric" pattern="[0-9]{3,20}" required placeholder="MT5 account number" className="field mono" />
                <label className="sr-only" htmlFor={`kind-${l.id}`}>Account type</label>
                <select id={`kind-${l.id}`} name="kind" className="field">
                  <option value="live">Live</option>
                  <option value="demo">Demo</option>
                </select>
                <label className="sr-only" htmlFor={`srv-${l.id}`}>Broker server (optional)</label>
                <input id={`srv-${l.id}`} name="server" placeholder="Broker server (optional)" className="field" />
                <button type="submit" className="btn btn-secondary">Bind</button>
              </form>
            )}

            <h3 className="label mt-6">Downloads</h3>
            {l.downloads.length ? (
              <ul className="space-y-1 text-sm">
                {l.downloads.map((f) => (
                  <li key={f.url}>
                    <a href={downloadHref(f.url)} className="text-neon underline">{f.name}</a>{' '}
                    <span className="text-fg-muted">v{f.version} · {size(f.size)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-2">{l.status === 'revoked' ? 'Not available for a revoked license.' : 'No files published yet.'}</p>
            )}

            {l.status === 'active' && l.accounts.length > 0 && (
              <button type="button" className="btn btn-ghost mt-4 px-0" onClick={() => certificate(l)}>
                Download offline license certificate (.lic)
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
}
