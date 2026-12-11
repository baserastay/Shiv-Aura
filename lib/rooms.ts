import type { PropertyItem, RoomCategory } from './types'

/** Room categories guests can see (hidden and unnamed ones are left out) */
export const visibleRooms = (p?: Pick<PropertyItem, 'rooms'> | null): RoomCategory[] =>
  (Array.isArray(p?.rooms) ? p!.rooms! : []).filter(r => r && !r.hidden && (r.name ?? '').trim())

/** First number in a price text: "₹4,500" → 4500, "Starting From ₹10,000" → 10000. null when there is none */
export function priceNumber(price?: string): number | null {
  const m = (price ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** Price text with exactly one "/ night" at the end ("₹4,500" and "₹4,500 / night" both → "₹4,500 / night") */
export const perNight = (price?: string) => {
  const t = (price ?? '').trim().replace(/\s*\/\s*night\s*$/i, '')
  return t ? `${t} / night` : ''
}

/** Cheapest visible room category that has a price (used for "From ₹… / night" on cards) */
export function cheapestRoom(p?: Pick<PropertyItem, 'rooms'> | null): RoomCategory | null {
  let best: RoomCategory | null = null, bestN = Infinity
  for (const r of visibleRooms(p)) {
    const n = priceNumber(r.price)
    if (n !== null && n < bestN) { best = r; bestN = n }
  }
  return best
}

/** Card price: "From ₹4,500 / night" when the hotel has several priced room categories, the room's price when it has one */
export function roomPriceLabel(p?: Pick<PropertyItem, 'rooms'> | null): string {
  const rooms = visibleRooms(p), r = cheapestRoom(p)
  if (!r) return ''
  const t = perNight(r.price)
  return rooms.length > 1 && !/^(from|starting)/i.test(t) ? `From ${t}` : t
}

/** What a new room category starts with (the admin edits these per room) */
export const ROOM_FEATURES = ['1 Private Bathroom', '1 Private Balcony']
export const ROOM_AMENITIES = ['Air Conditioning', 'Free Wi-Fi', 'Television', 'Attached Bathroom', 'Hot Water', 'Daily Housekeeping']

/** "Standard" → "Standard Room" (a name that already says room / suite is left alone) */
export const roomTitle = (name: string) => { const t = (name ?? '').trim(); return !t || /room|suite|villa|cottage|dorm/i.test(t) ? t : `${t} Room` }

export const newRoom = (existing: RoomCategory[] = []): RoomCategory => {
  let n = existing.length + 1
  const ids = new Set(existing.map(r => r.id))
  while (ids.has(`r${n}`)) n++
  return { id: `r${n}`, name: '', price: '', guests: '2 Guests', bed: '', size: '', description: '', images: [], amenities: [...ROOM_AMENITIES], features: [...ROOM_FEATURES], hidden: false }
}

/** The room types that are not in the list yet (compared by name, ignoring case) are added at the end, ready to be priced */
export function addRoomTypes(existing: RoomCategory[], types: string[]): RoomCategory[] {
  const out = [...existing]
  for (const name of types) {
    const t = name.trim()
    if (!t || out.some(r => r.name.trim().toLowerCase() === t.toLowerCase())) continue
    out.push({ ...newRoom(out), name: t })
  }
  return out
}
