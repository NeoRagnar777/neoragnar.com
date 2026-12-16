/* Browser client for the store API (server/src/app.ts). Used by the islands. */
import { STORE } from '@/config/site'

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${STORE.apiBase}${path}`, {
      ...init,
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers ?? {}) },
    })
  } catch {
    throw new ApiError(0, 'network', 'Could not reach the store. Check your connection and try again.')
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'error', data.message ?? 'Something went wrong. Please try again.')
  return data as T
}

const post = <T>(path: string, body: unknown) => call<T>(path, { method: 'POST', body: JSON.stringify(body) })

export type LicenseView = {
  id: string
  key: string
  product: string
  productName: string
  plan: string
  status: 'active' | 'revoked' | 'expired'
  expiresAt: string | null
  updatesUntil: string | null
  maxLive: number
  maxDemo: number
  accounts: { account: string; kind: 'live' | 'demo'; server: string | null; since: string; lastSeen: string | null }[]
  changes: { used: number; limit: number; resetsAt: string | null }
  downloads: { name: string; version: string; size: number; url: string }[]
}

export type OrderView = {
  id: string
  status: 'pending' | 'paid' | 'refunded' | 'cancelled'
  email: string
  currency: string
  subtotalCents: number
  createdAt: string
  paidAt: string | null
  items: { product: string; productName: string; plan: string; planName: string; priceCents: number }[]
  licenses: LicenseView[]
}

export const api = {
  checkout: (email: string, items: { product: string; plan: string }[]) =>
    post<{ orderId: string; accessToken: string; checkoutUrl: string }>('/checkout', { email, items, acceptTerms: true }),
  order: (id: string, token: string) => call<OrderView>(`/orders/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } }),
  lookup: (email: string, key: string) => post<{ licenses: LicenseView[] }>('/licenses/lookup', { email, key }),
  bind: (email: string, key: string, account: string, kind: 'live' | 'demo', server?: string) =>
    post<{ license: LicenseView }>('/licenses/bind', { email, key, account, kind, server }),
  release: (email: string, key: string, account: string) => post<{ license: LicenseView }>('/licenses/release', { email, key, account }),
  certificate: (email: string, key: string) => post<{ certificate: string }>('/licenses/certificate', { email, key }),
  contact: (body: Record<string, unknown>) => post<{ ok: true }>('/contact', body),
  notify: (body: Record<string, unknown>) => post<{ ok: true }>('/notify', body),
  mockComplete: (order: string, outcome: 'paid' | 'cancel') => post<{ ok: true; outcome: string }>('/mock/complete', { order, outcome }),
}

/** Absolute download URL (the API returns paths). */
export const downloadHref = (url: string) => (url.startsWith('/api/') ? `${STORE.apiBase}${url.slice(4)}` : url)
