import { useState, type SubmitEvent } from 'react'
import { api, ApiError } from '@/lib/api'
import { Honeypot, Turnstile } from './spam'
import { spamFields, useFormStart } from './spam-utils'

type Props = { product: string; productName: string }

export default function NotifyForm({ product, productName }: Props) {
  const started = useFormStart()
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setState('sending')
    setError('')
    try {
      await api.notify({
        email: String(data.get('email') ?? ''),
        product,
        consent: data.get('consent') === 'on',
        ...spamFields(form, started.current),
      })
      setState('done')
    } catch (err) {
      setState('error')
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  if (state === 'done')
    return (
      <p className="notice notice-neon" role="status">
        Thanks. One email will go out when {productName} is released. Nothing else.
      </p>
    )

  return (
    <form onSubmit={submit} className="space-y-3" noValidate={false}>
      <label className="label" htmlFor={`notify-${product}`}>
        Email me when {productName} is released
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id={`notify-${product}`} name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field" />
        <button type="submit" className="btn btn-primary shrink-0" disabled={state === 'sending'}>
          {state === 'sending' ? 'Sending…' : 'Notify me'}
        </button>
      </div>
      <label className="flex items-start gap-2 text-sm text-fg-2">
        <input type="checkbox" name="consent" required className="mt-1 accent-[var(--nr-neon)]" />
        <span>
          Send me one email about this release. I can ask for my address to be deleted at any time (
          <a className="underline hover:text-fg" href="/legal/privacy/">privacy</a>).
        </span>
      </label>
      <Honeypot />
      <Turnstile />
      {state === 'error' && (
        <p className="text-sm text-hot" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
