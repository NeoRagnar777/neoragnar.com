/* Outgoing email. Transports:
   - log      → writes each message to DATA_DIR/outbox/ (development, tests)
   - resend   → Resend HTTP API   (MAIL_API_KEY)
   - postmark → Postmark HTTP API (MAIL_API_KEY = server token)
   The sender address (MAIL_FROM) is configuration: use an address on this
   brand's own domain only. */

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Config } from './config.ts'
import type { FetchLike } from './providers/types.ts'

export type Mail = { to: string; subject: string; text: string; replyTo?: string }

export interface Mailer {
  send(mail: Mail): Promise<void>
}

/** Collects messages in memory — for tests. */
export function memoryMailer(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = []
  return { sent, send: async (m) => void sent.push(m) }
}

export function createMailer(cfg: Config, fetchImpl?: FetchLike): Mailer {
  const doFetch: FetchLike = fetchImpl ?? (globalThis.fetch as unknown as FetchLike)
  const from = cfg.mail.from || 'Store <store@localhost>'

  if (cfg.mail.transport === 'log') {
    const dir = join(cfg.dataDir, 'outbox')
    return {
      async send(m) {
        mkdirSync(dir, { recursive: true })
        const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 8)}.txt`
        writeFileSync(join(dir, name), `From: ${from}\nTo: ${m.to}\nSubject: ${m.subject}\n\n${m.text}\n`)
      },
    }
  }

  if (cfg.mail.transport === 'resend') {
    return {
      async send(m) {
        const res = await doFetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${cfg.mail.apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from,
            to: [m.to],
            subject: m.subject,
            text: m.text,
            reply_to: m.replyTo || cfg.mail.replyTo || undefined,
          }),
        })
        if (!res.ok) throw new Error(`mail: resend HTTP ${res.status}`)
      },
    }
  }

  if (cfg.mail.transport === 'postmark') {
    return {
      async send(m) {
        const res = await doFetch('https://api.postmarkapp.com/email', {
          method: 'POST',
          headers: {
            'X-Postmark-Server-Token': cfg.mail.apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            From: from,
            To: m.to,
            Subject: m.subject,
            TextBody: m.text,
            ReplyTo: m.replyTo || cfg.mail.replyTo || undefined,
            MessageStream: 'outbound',
          }),
        })
        if (!res.ok) throw new Error(`mail: postmark HTTP ${res.status}`)
      },
    }
  }

  throw new Error(`Unknown MAIL_TRANSPORT "${String(cfg.mail.transport)}"`)
}
