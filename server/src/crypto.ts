/* Small, dependency-free crypto helpers: ids, license keys, HMAC tokens and
   Ed25519 signatures. The signed formats are specified in
   docs/LICENSING-AND-DELIVERY.md so the EA side can implement them later. */

import { createHash, createHmac, randomBytes, sign, verify, timingSafeEqual, type KeyObject } from 'node:crypto'

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export function randomId(prefix: string, bytes = 12): string {
  return `${prefix}_${randomBytes(bytes).toString('base64url')}`
}

/** "NR-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX": 25 Crockford base32 chars = 125 random bits. */
export function newLicenseKey(): string {
  const bytes = randomBytes(25)
  const chars = [...bytes].map((b) => CROCKFORD[b & 31])
  const groups: string[] = []
  for (let i = 0; i < 25; i += 5) groups.push(chars.slice(i, i + 5).join(''))
  return `NR-${groups.join('-')}`
}

/** Normalises what a buyer types: case, spaces, look-alike letters. */
export function normaliseKey(input: string): string {
  return input
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[O]/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/^NR-?/, 'NR-')
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

export function hmacHex(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

const b64u = (s: string | Buffer) => Buffer.from(s).toString('base64url')
const unb64u = (s: string) => Buffer.from(s, 'base64url')

/* ---- HMAC tokens (download links) ---------------------------------------
   token = base64url(JSON payload) + "." + base64url(HMAC-SHA256(secret, payloadB64))
   ------------------------------------------------------------------------- */

export function signToken(secret: string, payload: Record<string, unknown>): string {
  const body = b64u(JSON.stringify(payload))
  const mac = createHmac('sha256', secret).update(body).digest('base64url')
  return `${body}.${mac}`
}

export function readToken<T>(secret: string, token: string): T | null {
  const [body, mac] = token.split('.')
  if (!body || !mac) return null
  const expected = createHmac('sha256', secret).update(body).digest('base64url')
  if (!safeEqual(mac, expected)) return null
  try {
    return JSON.parse(unb64u(body).toString('utf8')) as T
  } catch {
    return null
  }
}

/* ---- Ed25519 signed envelopes (license certificates, verify responses) --
   Signed bytes are the ASCII of `${prefix}.${payloadB64}` so a verifier can
   check the signature before parsing any JSON.
   ------------------------------------------------------------------------- */

export function signEnvelope(privateKey: KeyObject, prefix: string, payload: Record<string, unknown>): string {
  const body = b64u(JSON.stringify(payload))
  const message = Buffer.from(`${prefix}.${body}`, 'ascii')
  const sig = sign(null, message, privateKey).toString('base64url')
  return `${prefix}.${body}.${sig}`
}

export function openEnvelope<T>(publicKey: KeyObject, prefix: string, envelope: string): T | null {
  const parts = envelope.split('.')
  if (parts.length !== 3 || parts[0] !== prefix) return null
  const [, body, sig] = parts
  const ok = verify(null, Buffer.from(`${prefix}.${body}`, 'ascii'), publicKey, unb64u(sig))
  if (!ok) return null
  try {
    return JSON.parse(unb64u(body).toString('utf8')) as T
  } catch {
    return null
  }
}

/** Raw 32-byte Ed25519 public key, base64 — what an EA would embed. */
export function rawPublicKeyB64(publicKey: KeyObject): string {
  const jwk = publicKey.export({ format: 'jwk' }) as { x: string }
  return Buffer.from(jwk.x, 'base64url').toString('base64')
}
