import crypto from 'node:crypto'
import { enquiryRepository as repo } from './enquiry.repository.js'
import { ApiError } from '../../utils/ApiError.js'

const DEDUPE_MS = 10 * 60_000
const DEDUPE_FIELDS = ['name', 'phone', 'email', 'propertyId', 'propertyTitle', 'roomType', 'checkIn', 'checkOut', 'guests', 'rooms', 'message', 'source']

export const enquiryService = {
  // The same form sent again within 10 minutes (double click, retry, page reload) returns the first enquiry.
  // A unique index on dedupeKey makes this hold even for requests arriving at the same moment.
  async create(data, user) {
    const { website, ...rest } = data
    const dedupeKey = crypto.createHash('sha256').update(JSON.stringify(DEDUPE_FIELDS.map(f => rest[f] ?? null))).digest('hex')
    await repo.releaseDedupeKeys(dedupeKey, new Date(Date.now() - DEDUPE_MS))
    // looked up first, so this also holds if the unique index is ever missing (the index covers same-instant requests)
    const already = await repo.findByDedupeKey(dedupeKey)
    if (already) return already
    for (let attempt = 0; ; attempt++) {
      try { return await repo.create({ ...rest, user: user?._id, dedupeKey }) }
      catch (e) {
        if (e?.code !== 11000 || attempt >= 2) throw e
        const existing = await repo.findByDedupeKey(dedupeKey)
        if (existing) return existing
      }
    }
  },
  async list(q) { const { items, total } = await repo.list(q); return { items, meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } } },
  async update(id, patch) { const e = await repo.update(id, patch); if (!e) throw ApiError.notFound('Enquiry not found'); return e },
  async remove(id) { if (!(await repo.delete(id))) throw ApiError.notFound('Enquiry not found') },
}
