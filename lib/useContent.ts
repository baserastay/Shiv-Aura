'use client'
import { createContext, createElement, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SiteContent } from './types'
import { siteOf } from './site'
import { singleHotel } from './hotel'
import { fill, fillParts, pickText, type TextKey } from './texts'
import { countOptions, guestLabel, roomCountLabel } from './guestOptions'

// Content rendered by the server is handed to every component through this context,
// so the first paint already has the real data. If it is missing, the browser fetches it.
const ContentContext = createContext<SiteContent | null>(null)
let cache: SiteContent | null = null
let pending: Promise<SiteContent> | null = null

/** true only for a real content object (an API error body like { error } must never be used as content) */
export const isSiteContent = (d: any): d is SiteContent =>
  !!d && typeof d === 'object' && Array.isArray(d.properties) && !!d.hero && typeof d.hero === 'object'

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

// Loads /api/content in the browser. Retries a few times (server restarting, short network drop, 429/503).
async function load(): Promise<SiteContent> {
  let last: unknown
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await wait(1500 * attempt)
    try {
      const r = await fetch('/api/content', { cache: 'no-store' })
      if (!r.ok) throw new Error(`content request failed (${r.status})`)
      const d = await r.json()
      if (!isSiteContent(d)) throw new Error('content response has an unexpected shape')
      return singleHotel(d) // visitors only ever get the one hotel
    } catch (e) { last = e }
  }
  throw last
}

export function ContentProvider({ initial, children }: { initial: SiteContent | null; children: ReactNode }) {
  // browser only: on the server this module is shared by all visitors, so nothing may be remembered there
  if (initial && typeof window !== 'undefined') cache = initial
  return createElement(ContentContext.Provider, { value: initial }, children)
}

export function useContent() {
  const fromServer = useContext(ContentContext)
  const [c, setC] = useState<SiteContent | null>(fromServer ?? (typeof window !== 'undefined' ? cache : null))
  useEffect(() => {
    if (c) return
    let alive = true
    pending = pending || load()
    pending.then(d => { cache = d; if (alive) setC(d) }).catch(() => { pending = null })
    return () => { alive = false }
  }, [c])
  return c
}

/** Brand (name, tagline, logo…) set in Admin → "Site & Brand", with safe defaults while loading */
export function useSite() {
  return siteOf(useContent())
}

/** Fixed website texts, editable in Admin → "Website Texts".
 *  const t = useText();  t('rooms_check_button')  ·  t('loc_title', { name: site.name })
 *  Returns the admin's wording when there is one, otherwise the built-in text (lib/texts.ts). */
export function useText() {
  const saved = useContent()?.site?.texts
  return useCallback((key: TextKey, vars?: Record<string, string | number>) => fill(pickText(saved, key), vars), [saved])
}

/** A text whose {placeholders} are links or other elements: fillNodes(t('send_failed'), { phone: <a …/> }) */
export const fillNodes = (text: string, vars: Record<string, ReactNode>): ReactNode =>
  fillParts<ReactNode>(text, vars).map((part, i) => createElement(Fragment, { key: i }, part))

/** "Number of guests" / "Number of rooms" choices for the forms: 1…max as set in Admin → Site & Brand, with their labels */
export function useBookingOptions() {
  const { maxGuests, maxRooms } = useSite()
  const t = useText()
  return useMemo(() => ({
    guestOptions: countOptions(maxGuests),
    roomOptions: countOptions(maxRooms),
    guestLabel: (v: string) => guestLabel(v, t('form_guest_one'), t('form_guest_many')),
    roomLabel: (v: string) => roomCountLabel(v, t('form_room_one'), t('form_room_many')),
  }), [maxGuests, maxRooms, t])
}
