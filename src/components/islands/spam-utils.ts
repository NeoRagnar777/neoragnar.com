/* Shared anti-spam helpers for the public forms: time since the form was
   shown, the hidden honeypot value and (only if configured) the Cloudflare
   Turnstile token. The server re-checks all of it. */
import { useEffect, useRef } from 'react'
import { STORE } from '@/config/site'

export function useFormStart() {
  const started = useRef(Date.now())
  useEffect(() => {
    if (!STORE.turnstileSiteKey || document.getElementById('cf-turnstile-js')) return
    const s = document.createElement('script')
    s.id = 'cf-turnstile-js'
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'
    s.async = true
    s.defer = true
    document.head.appendChild(s)
  }, [])
  return started
}

export function spamFields(form: HTMLFormElement, started: number) {
  const data = new FormData(form)
  return {
    website: String(data.get('website') ?? ''),
    elapsedMs: Date.now() - started,
    turnstileToken: String(data.get('cf-turnstile-response') ?? ''),
  }
}
