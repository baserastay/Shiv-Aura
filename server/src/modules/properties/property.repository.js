import { Property } from './property.model.js'
import { settingsRepository } from '../settings/settings.repository.js'

export const MAX_PROPERTIES = 1000 // same limit as the admin panel's full save
export const MAX_BOOKED_DATES = 3000
const numeric = id => (/^\d{1,15}$/.test(id) ? Number(id) : 0)

const LIVE = { deletedAt: null }
const BY_ORDER = { order: 1, createdAt: 1 }

export const propertyRepository = {
  listPublic: () => Property.find({ ...LIVE, hidden: false }).sort(BY_ORDER),
  listLive: () => Property.find(LIVE).sort(BY_ORDER),
  listTrash: () => Property.find({ deletedAt: { $ne: null } }).sort({ deletedAt: -1 }),
  findByPublicId: id => Property.findOne({ publicId: id }),
  findPublicByPublicId: id => Property.findOne({ publicId: id, ...LIVE, hidden: false }),
  create: data => Property.create(data),
  update: (id, patch) => Property.findOneAndUpdate({ publicId: id }, patch, { new: true, runValidators: true }),
  purge: id => Property.deleteOne({ publicId: id, deletedAt: { $ne: null } }),
  count: filter => Property.countDocuments(filter),
  all: () => Property.find({}),

  // Live property only (not in Recovery); `extra` adds conditions that are checked atomically with the write
  updateLive: (id, patch, extra = {}) => Property.findOneAndUpdate({ publicId: id, ...LIVE, ...extra }, patch, { new: true, runValidators: true }),
  // Availability. Each step is one atomic array operation, so parallel requests never overwrite each other.
  async changeBookedDates(id, { block, unblock }) {
    let p
    if (block.length) {
      const fits = { $expr: { $lte: [{ $size: { $setUnion: [{ $ifNull: ['$bookedDates', []] }, block] } }, MAX_BOOKED_DATES] } }
      p = await this.updateLive(id, { $addToSet: { bookedDates: { $each: block } } }, fits)
      if (!p) return null
    }
    if (unblock.length) p = await this.updateLive(id, { $pullAll: { bookedDates: unblock } })
    if (block.length && p) p = await this.updateLive(id, { $push: { bookedDates: { $each: [], $sort: 1 } } }) // keep them stored in date order
    return p
  },

  // Highest numeric id in use (0 if none)
  async maxNumericId(session) {
    const ids = await Property.find({}, { publicId: 1 }).session(session ?? null).lean()
    return Math.max(0, ...ids.map(p => numeric(p.publicId)))
  },
  numericId: numeric,
  // New ids come from a counter that only goes up, so the id of a permanently deleted property is never given out again
  async nextPublicId() { return String(await settingsRepository.nextPropertySeq(await this.maxNumericId())) },
  async maxOrder() {
    const last = await Property.findOne(LIVE).sort({ order: -1 }).lean()
    return last?.order ?? 0
  },
  async setOrder(publicIds) {
    await Property.bulkWrite(publicIds.map((publicId, i) => ({ updateOne: { filter: { publicId }, update: { order: i + 1 } } })))
  },
  // Replace all properties in one go (used by the admin panel's "Save")
  async replaceAll(docs, session, { keepOtherTrash = false } = {}) {
    // keep the original creation date of existing properties
    const existing = new Map((await Property.find({}, { publicId: 1, createdAt: 1 }).session(session ?? null).lean()).map(p => [p.publicId, p.createdAt]))
    const now = new Date()
    const keep = docs.map(d => d.publicId)
    const ops = docs.map(d => ({ replaceOne: { filter: { publicId: d.publicId }, replacement: { ...d, createdAt: existing.get(d.publicId) ?? now, updatedAt: now }, upsert: true } }))
    // Not in the save at all:
    //  - in Recovery → deleted for good (this is the admin panel's "Delete permanently")
    //  - still live  → moved to Recovery, never destroyed (a stale/buggy/malicious save can't wipe the site)
    if (!keepOtherTrash) ops.push({ deleteMany: { filter: { publicId: { $nin: keep }, deletedAt: { $ne: null } } } })
    ops.push({ updateMany: { filter: { publicId: { $nin: keep }, ...LIVE }, update: { $set: { deletedAt: now, order: 0, updatedAt: now } } } })
    await Property.bulkWrite(ops, { ordered: true, session, timestamps: false })
  },
}
