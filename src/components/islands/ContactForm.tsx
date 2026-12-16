import { useState, type SubmitEvent } from 'react'
import { api, ApiError } from '@/lib/api'
import { Honeypot, Turnstile } from './spam'
import { spamFields, useFormStart } from './spam-utils'

const topics = [
  ['pre-sale', 'Question before buying'],
  ['install', 'Installation or setup'],
  ['license', 'License or account binding'],
  ['billing', 'Payment, invoice or refund'],
  ['bug', 'Something isn’t working'],
  ['other', 'Something else'],
] as const

export default function ContactForm() {
  const started = useFormStart()
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    setState('sending')
    setError('')
    try {
      await api.contact({
        email: String(d.get('email') ?? ''),
        topic: String(d.get('topic') ?? 'other'),
        orderRef: String(d.get('orderRef') ?? ''),
        message: String(d.get('message') ?? ''),
        ...spamFields(form, started.current),
      })
      setState('sent')
    } catch (err) {
      setState('error')
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    }
  }

  if (state === 'sent')
    return (
      <div className="notice notice-neon" role="status">
        Message received. The reply comes from the support address to the email you entered — check your spam folder if you don’t see it.
      </div>
    )

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-email">Your email</label>
          <input id="c-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="c-topic">Topic</label>
          <select id="c-topic" name="topic" className="field" defaultValue="pre-sale">
            {topics.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="c-order">Order number <span className="text-fg-muted">(if you have one)</span></label>
        <input id="c-order" name="orderRef" className="field mono" placeholder="ord_…" autoComplete="off" />
      </div>
      <div>
        <label className="label" htmlFor="c-msg">Message</label>
        <textarea id="c-msg" name="message" required minLength={10} rows={7} className="field" placeholder="What happened, what you expected, your MT5 build and broker. Never send passwords or full license keys." />
      </div>
      <Honeypot />
      <Turnstile />
      <button type="submit" className="btn btn-primary btn-lg" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {state === 'error' && <p className="text-sm text-hot" role="alert">{error}</p>}
    </form>
  )
}
