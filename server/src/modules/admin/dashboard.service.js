// Numbers for the admin "Overview" tab.
// The public website shows ONE hotel (the first live listing that is not hidden, same rule as lib/hotel.ts),
// so the dashboard is framed around that hotel and its room categories; the other listings are "old listings".
import { userRepository } from '../users/user.repository.js'
import { propertyRepository } from '../properties/property.repository.js'
import { settingsRepository } from '../settings/settings.repository.js'
import { Enquiry } from '../enquiries/enquiry.model.js'

const pad = n => String(n).padStart(2, '0')
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const daysFrom = (start, n) => Array.from({ length: n }, (_, i) => key(addDays(start, i)))

// Consecutive booked nights → [{ from, to (last night), nights }]
function stays(sorted, fromKey, limit = 5, toKey = '9999-12-31') {
  const out = []
  for (const d of sorted) {
    if (d < fromKey) continue
    if (d > toKey) break
    const last = out[out.length - 1]
    if (last && key(addDays(new Date(last.to + 'T00:00:00'), 1)) === d) { last.to = d; last.nights++ }
    else { if (out.length === limit) break; out.push({ from: d, to: d, nights: 1 }) }
  }
  return out
}

export const dashboardService = {
  async summary() {
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const todayKey = key(today)
    const next7 = daysFrom(today, 7), next30 = daysFrom(today, 30)
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const thisMonth = daysFrom(monthStart, new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate())
    const weekAgo = addDays(today, -6) // 7 days incl. today
    const prevWeekStart = addDays(today, -13)
    const chartStart = addDays(today, -13)

    const [users, activeUsers, blockedUsers, admins, newUsers, live, trash, enquiries, settings] = await Promise.all([
      userRepository.count(), userRepository.count({ status: 'active' }), userRepository.count({ status: 'blocked' }),
      userRepository.count({ role: 'admin' }), userRepository.count({ createdAt: { $gte: weekAgo } }),
      propertyRepository.listLive(), propertyRepository.count({ deletedAt: { $ne: null } }),
      Enquiry.find({}, { propertyId: 1, propertyTitle: 1, status: 1, createdAt: 1, name: 1, checkIn: 1, checkOut: 1, guests: 1, source: 1 }).sort({ createdAt: -1 }).lean(),
      settingsRepository.get().catch(() => null),
    ])
    const site = settings?.site ?? {}

    // Link enquiries to properties by id, or by title for forms that only send the name
    const liveIds = new Set(live.map(p => p.publicId))
    const byTitle = new Map(live.flatMap(p => [[p.title?.trim().toLowerCase(), p.publicId], [p.cardTitle?.trim().toLowerCase(), p.publicId]]).filter(([t]) => t))
    const propOf = e => (e.propertyId && liveIds.has(e.propertyId) ? e.propertyId : byTitle.get(e.propertyTitle?.trim().toLowerCase()) ?? null)
    const kindOfProp = p => ((p.propertyType ?? '').trim().toLowerCase() === 'hotel' ? 'hotel' : 'farm')

    // Enquiry numbers for the whole site, per property and per kind, counted in ONE pass over the enquiries
    // (they arrive newest first, so the first 5 of each group are its "recent" ones).
    const chartDays = daysFrom(chartStart, 14), dayIndex = new Map(chartDays.map((d, i) => [d, i]))
    const tally = () => ({ total: 0, new: 0, contacted: 0, closed: 0, last7Days: 0, prev7Days: 0, daily: new Array(14).fill(0), recent: [] })
    const all = tally(), perProp = new Map(live.map(p => [p.publicId, tally()])), perKind = { farm: tally(), hotel: tally() }
    const kindOf = new Map(live.map(p => [p.publicId, kindOfProp(p)]))
    let unassigned = 0
    for (const e of enquiries) {
      const created = new Date(e.createdAt)
      const week = created >= weekAgo ? 'last7Days' : created >= prevWeekStart ? 'prev7Days' : null
      const day = created >= chartStart ? dayIndex.get(key(created)) : undefined
      const pid = propOf(e)
      if (!pid) unassigned++
      for (const t of pid ? [all, perProp.get(pid), perKind[kindOf.get(pid)]] : [all]) {
        t.total++
        if (e.status === 'new' || e.status === 'contacted' || e.status === 'closed') t[e.status]++
        if (week) t[week]++
        if (day !== undefined) t.daily[day]++
        if (t.recent.length < 5) t.recent.push({ id: String(e._id), name: e.name, status: e.status, createdAt: e.createdAt, checkIn: e.checkIn, checkOut: e.checkOut, guests: e.guests, propertyTitle: e.propertyTitle, source: e.source })
      }
    }
    const enqStats = t => ({ ...t, daily: chartDays.map((d, i) => ({ date: d, count: t.daily[i] })) })

    const properties = live.map(p => {
      const dates = [...p.bookedDates].sort() // stays() needs them in date order
      const booked = new Set(dates)
      const count = days => days.filter(d => booked.has(d)).length
      const nextFree = next30.concat(daysFrom(addDays(today, 30), 335)).find(d => !booked.has(d)) ?? null
      const upcoming = stays(dates, todayKey)
      // every booking that falls in the next 30 nights (no limit; a stay running past day 30 is cut at day 30)
      const staysNext30 = stays(dates, todayKey, Infinity, next30[next30.length - 1])
      const issues = []
      if (!p.images.length) issues.push('No photos')
      else if (p.images.length < 5) issues.push(`Only ${p.images.length} photo${p.images.length > 1 ? 's' : ''}`)
      if ((p.description ?? '').trim().length < 50) issues.push('Short description')
      if (!p.amenities.length) issues.push('No amenities')
      if (!(p.price ?? '').trim()) issues.push('No price')
      if (!p.mapQuery) issues.push('No map location')
      return {
        kind: kindOf.get(p.publicId), propertyType: p.propertyType || 'Farmhouse',
        id: p.publicId, title: p.cardTitle || p.title, location: p.cardLocation || p.location, price: p.cardPrice || p.price,
        coverImage: p.coverImage || p.images[0] || '', hidden: p.hidden, photos: p.images.length,
        occupancy: {
          next7: Math.round((count(next7) / 7) * 100), next30: Math.round((count(next30) / 30) * 100),
          thisMonth: Math.round((count(thisMonth) / thisMonth.length) * 100),
          bookedNext7: count(next7), bookedNext30: count(next30), bookedToday: booked.has(todayKey),
        },
        nextFreeDate: nextFree,
        upcomingStays: upcoming,
        staysNext30,
        next30Days: next30.map(d => ({ date: d, booked: booked.has(d) })),
        enquiries: enqStats(perProp.get(p.publicId)),
        issues,
      }
    })

    // Totals for a group of properties (all, farmhouses, hotels)
    const totals = list => {
      const n = list.length, sum = f => list.reduce((t, p) => t + f(p), 0)
      return {
        live: n, visible: list.filter(p => !p.hidden).length, hidden: list.filter(p => p.hidden).length,
        bookedNightsNext30Days: sum(p => p.occupancy.bookedNext30), bookedNightsNext7Days: sum(p => p.occupancy.bookedNext7),
        occupancyNext30Days: n ? Math.round((sum(p => p.occupancy.bookedNext30) / (n * 30)) * 100) : 0,
        occupancyNext7Days: n ? Math.round((sum(p => p.occupancy.bookedNext7) / (n * 7)) * 100) : 0,
        occupiedToday: list.filter(p => p.occupancy.bookedToday).length,
        needAttention: list.filter(p => p.issues.length).length,
      }
    }
    const kinds = Object.fromEntries(['farm', 'hotel'].map(k => {
      const list = properties.filter(p => p.kind === k)
      return [k, { properties: { ...totals(list), inRecovery: 0 }, enquiries: { ...enqStats(perKind[k]), unassigned: 0 } }]
    }))

    // The ONE hotel the public website shows: the first live listing that is not hidden (same rule as lib/hotel.ts).
    // The rest are "old listings" (visible or hidden) kept in Admin only.
    const hotelDoc = live.find(p => !p.hidden) ?? null
    const roomTypes = (Array.isArray(site.roomTypes) ? site.roomTypes : []).map(t => String(t ?? '').trim()).filter(Boolean)
    const restaurant = site.restaurant
    const restaurantMenuHasDishes = !!(restaurant && Array.isArray(restaurant.menu) && restaurant.menu.some(m => Array.isArray(m?.items) && m.items.some(i => (i?.name ?? '').trim())))
    const hotel = (() => {
      const oldListings = live.filter(p => p.publicId !== hotelDoc?.publicId).length
      const hiddenListings = live.filter(p => p.hidden).length
      if (!hotelDoc) return { exists: false, oldListings, hiddenListings, roomTypes, categories: [], liveRoomCount: 0, issues: [], usingFallback: false }
      const own = (hotelDoc.rooms ?? []).filter(r => r && !r.hidden && (r.name ?? '').trim())
      // Same rule as lib/hotel.ts: only a hotel with NO rooms at all (not merely all-hidden) is offered
      // on the website with the site's room types (not set up yet). All-hidden rooms show no categories.
      const usingFallback = (hotelDoc.rooms ?? []).length === 0 && roomTypes.length > 0
      const categories = own.length
        ? own.map(r => {
            const photos = (r.images ?? []).length
            const hasPrice = !!(r.price ?? '').trim()
            const hasDescription = (r.description ?? '').trim().length >= 20
            const issues = []
            if (!hasPrice) issues.push('No price')
            if (!photos) issues.push('No photos')
            if (!hasDescription) issues.push('No description')
            return { name: r.name.trim(), hasPrice, price: (r.price ?? '').trim(), photos, hasDescription, placeholder: false, issues }
          })
        : usingFallback
          ? roomTypes.map(name => ({ name, hasPrice: false, price: '', photos: 0, hasDescription: false, placeholder: true, issues: ['Not set up yet (no price, photos or details)'] }))
          : []
      // Hotel-, brand- and restaurant-level gaps worth surfacing (cheap to compute).
      const issues = []
      if (categories.length === 0) issues.push('No room categories are shown on the website')
      if (!(hotelDoc.images ?? []).length && !own.some(r => (r.images ?? []).length)) issues.push('No photos')
      if (!(hotelDoc.mapQuery ?? '').trim() && !(hotelDoc.location ?? '').trim()) issues.push('No map location')
      if (restaurant && restaurant.show && !restaurantMenuHasDishes) issues.push('Restaurant block is on but its menu is empty')
      return {
        exists: true, id: hotelDoc.publicId, title: hotelDoc.cardTitle || hotelDoc.title,
        liveRoomCount: categories.length, usingFallback, categories, issues, oldListings, hiddenListings,
      }
    })()

    return {
      generatedAt: new Date().toISOString(),
      users: { total: users, active: activeUsers, blocked: blockedUsers, admins, newLast7Days: newUsers },
      properties: { ...totals(properties), inRecovery: trash },
      enquiries: { ...enqStats(all), unassigned },
      hotel,
      kinds,
      propertyStats: properties,
    }
  },
}
