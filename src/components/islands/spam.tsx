/* Hidden honeypot field and optional Turnstile widget for the public forms. */
import { STORE } from '@/config/site'

export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Leave this empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}

export function Turnstile() {
  if (!STORE.turnstileSiteKey) return null
  return <div className="cf-turnstile mt-3" data-sitekey={STORE.turnstileSiteKey} data-theme="dark" />
}
