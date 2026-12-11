import type { PropertyItem, SiteContent } from './types'
import { siteOf } from './site'
import { addRoomTypes } from './rooms'

// The website is ONE hotel with a few room categories (Standard, Deluxe, Super Deluxe).
// The hotel is the first listing that is not hidden; any other listing is kept in Admin only.

/** The hotel shown on the website (null until one is set up) */
export const hotelOf = (c?: Pick<SiteContent, 'properties'> | null): PropertyItem | null =>
  (Array.isArray(c?.properties) ? c!.properties : []).find(p => p && !p.hidden) ?? null

/** Content as visitors get it: only the hotel, never the other listings.
 *  A hotel that has no room categories of its own yet gets the site's room types (Standard, Deluxe, Super Deluxe),
 *  so the website always offers them; prices and photos are added in Admin. */
export function singleHotel<T extends SiteContent | null>(c: T): T {
  if (!c) return c
  const h = hotelOf(c)
  if (!h) return { ...c, properties: [] } as T
  const rooms = (h.rooms ?? []).length ? h.rooms : addRoomTypes([], siteOf(c).roomTypes)
  return { ...c, properties: [{ ...h, rooms }] } as T
}
