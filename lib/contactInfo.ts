'use client'
import { useContent } from './useContent'
import type { Phone } from './types'

// The built-in number is used ONLY when the admin has not set one (or content could not load)
const FALLBACK_DIGITS = '919211255393'
const FALLBACK_DISPLAY = '+91 92112 55393'

const intl = (raw?: string) => {
  const d = (raw ?? '').replace(/\D/g, '')
  return d.length === 10 ? '91' + d : d
}

/** Links for one admin-entered phone row. `whatsapp` is '' when the row has no WhatsApp number (never link to a bare https://wa.me/). */
export function phoneLinks(p?: Phone | null) {
  const wa = intl(p?.whatsapp)
  const call = intl(p?.number) || wa
  return {
    display: p?.number?.trim() || (wa ? '+' + wa : ''),
    tel: call ? '+' + call : '',
    whatsapp: wa ? `https://wa.me/${wa}` : '',
  }
}

// Main phone / WhatsApp number, taken from Admin → "Send Us a Message" (first number)
export function usePrimaryContact() {
  const c = useContent()?.contact
  const p = c?.phones?.find(x => intl(x?.number) || intl(x?.whatsapp))
  const l = phoneLinks(p)
  // the main WhatsApp link falls back to the phone number when no separate WhatsApp number was entered
  const wa = intl(p?.whatsapp) || intl(p?.number)
  return {
    display: l.display || FALLBACK_DISPLAY,
    tel: l.tel || '+' + FALLBACK_DIGITS,
    whatsapp: `https://wa.me/${wa || FALLBACK_DIGITS}`,
  }
}
