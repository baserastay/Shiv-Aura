// "Number of guests" and "Number of rooms" choices used by every form on the website (Rooms search, room page, contact page).
// How far each list goes (1…max) is set in Admin → Site & Brand; the forms get their lists from useBookingOptions() in lib/useContent.ts.
import { fill } from './texts'

/** ['1', '2', … 'max'] */
export const countOptions = (max: number): string[] => Array.from({ length: Math.max(1, Math.floor(max) || 1) }, (_, i) => String(i + 1))

// the built-in lists (1–10), used until the settings are loaded
export const GUEST_OPTIONS: readonly string[] = countOptions(10)
export const ROOM_COUNT_OPTIONS: readonly string[] = countOptions(10)

/** "1 Guest" / "4 Guests". `one` / `many` are the admin's own wording ("{count} Guests") when given */
export const guestLabel = (v: string, one = '1 Guest', many = '{count} Guests') => (v === '1' ? fill(one, { count: v }) : fill(many, { count: v }))
export const roomCountLabel = (v: string, one = '1 Room', many = '{count} Rooms') => (v === '1' ? fill(one, { count: v }) : fill(many, { count: v }))
