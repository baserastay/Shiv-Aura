// Compatibility layer: the existing Next.js frontend reads/writes the whole site as ONE "content" object
// (GET/PUT /api/content). This service builds that object from MongoDB and saves it back,
// so the current admin panel and website work unchanged on top of the new backend.
import { stayTypesSchema, siteSchema } from '../settings/settings.validation.js'
import mongoose from 'mongoose'
import { propertyRepository } from '../properties/property.repository.js'
import { settingsRepository } from '../settings/settings.repository.js'
import { Settings } from '../settings/settings.model.js'
import { ApiError } from '../../utils/ApiError.js'
import { ContentSnapshot } from './snapshot.model.js'
import { contentBody } from './legacy.validation.js'

// Runs fn inside a transaction when MongoDB supports it (Atlas does); otherwise runs it directly.
async function inTransaction(fn) {
  const session = await mongoose.startSession()
  try {
    let result
    await session.withTransaction(async () => { result = await fn(session) })
    return result
  } catch (e) {
    if (e?.code === 20 || /Transaction numbers are only allowed/i.test(e?.message)) return fn(undefined) // standalone server
    throw e
  } finally { await session.endSession() }
}

const KEEP_BACKUPS = 20

// Keeps what the site looked like right before a full save, so any save can be undone
async function snapshot(session) {
  const content = JSON.parse(JSON.stringify(await legacyService.getContent({ isAdmin: true })))
  // Saving again without changing anything must not push older, different backups out of the list
  const same = ({ version, nextPropertyId, ...rest }) => JSON.stringify(rest)
  const last = await ContentSnapshot.findOne({}).sort({ createdAt: -1, _id: -1 }).session(session ?? null).lean()
  if (last && same(last.content) === same(content)) return
  await ContentSnapshot.create([{ version: content.version, properties: content.properties.length, trash: content.trash.length, content }], { session })
  const old = await ContentSnapshot.find({}, { _id: 1 }).sort({ createdAt: -1, _id: -1 }).skip(KEEP_BACKUPS).session(session ?? null).lean()
  if (old.length) await ContentSnapshot.deleteMany({ _id: { $in: old.map(o => o._id) } }, { session })
}

export const legacyService = {
  async getContent({ isAdmin }) {
    const [settings, live, trash] = await Promise.all([
      settingsRepository.get(),
      isAdmin ? propertyRepository.listLive() : propertyRepository.listPublic(),
      isAdmin ? propertyRepository.listTrash() : [],
    ])
    const s = settings.toJSON()
    return {
      version: String(s.contentVersion ?? 0), hero: s.hero, trustedBy: s.trustedBy, reviews: s.reviews, contact: s.contact, stayTypes: stayTypesSchema.parse(s.stayTypes ?? {}), site: siteSchema.catch(siteSchema.parse({})).parse(s.site ?? {}),
      properties: live.map(p => p.toJSON()), trash: trash.map(p => p.toJSON()),
      // id a new property must get: one that was never used, even by a permanently deleted property
      ...(isAdmin && { nextPropertyId: String(Math.max(settings.propertySeq ?? 0, ...[...live, ...trash].map(p => propertyRepository.numericId(p.publicId))) + 1) }),
    }
  },

  async saveContent(c, { force = false, keepOtherTrash = false } = {}) {
    const docs = []
    const add = (p, extra) => { const { id, deletedAt, ...fields } = p; docs.push({ ...fields, publicId: id, ...extra }) }
    c.properties.forEach((p, i) => add(p, { order: i + 1, deletedAt: null }))
    c.trash.forEach(p => add(p, { order: 0, deletedAt: p.deletedAt && !Number.isNaN(Date.parse(p.deletedAt)) ? new Date(p.deletedAt) : new Date() }))
    if (new Set(docs.map(d => d.publicId)).size !== docs.length) throw ApiError.badRequest('Two properties have the same id')
    // only the sections that were sent are written
    const sections = Object.fromEntries(['hero', 'trustedBy', 'reviews', 'contact', 'stayTypes', 'site'].filter(k => c[k] !== undefined).map(k => [k, c[k]]))
    return inTransaction(async session => {
      // Optimistic lock: refuse to overwrite changes saved from another tab/device in the meantime
      const current = await settingsRepository.get()
      const cur = current.contentVersion ?? 0
      if (!force && c.version !== String(cur))
        throw new ApiError(409, 'The content was changed in another tab or by another admin. Copy your edits, click the logo at the top left to refresh, then save again.')
      await snapshot(session)
      // ids in this save and ids already in the database are "used" from now on, even if this save deletes them
      const maxId = Math.max(await propertyRepository.maxNumericId(session), ...docs.map(d => propertyRepository.numericId(d.publicId)))
      const res = await Settings.findOneAndUpdate(
        { key: 'site' },
        { $set: sections, $inc: { contentVersion: 1 }, $max: { propertySeq: maxId } },
        { new: true, upsert: true, session, runValidators: true },
      )
      await propertyRepository.replaceAll(docs, session, { keepOtherTrash })
      return { version: String(res.contentVersion) }
    })
  },

  // Backups (admin): list without the heavy content, and restore one
  async listBackups() {
    const list = await ContentSnapshot.find({}, { content: 0 }).sort({ createdAt: -1, _id: -1 }).lean()
    return list.map(b => ({ id: String(b._id), createdAt: b.createdAt, version: b.version, properties: b.properties, trash: b.trash }))
  },
  async restoreBackup(id) {
    const b = await ContentSnapshot.findById(id).lean()
    if (!b) throw ApiError.notFound('Backup not found')
    const parsed = contentBody.safeParse(b.content)
    if (!parsed.success) throw ApiError.badRequest(`This backup cannot be restored (${parsed.error.issues[0].path.join('.')}: ${parsed.error.issues[0].message})`)
    // force: the backup's own version is old by definition. The current state is backed up first, so a restore can be undone too.
    // Recovery items that are newer than the backup stay in Recovery (a restore never destroys anything)
    return this.saveContent(parsed.data, { force: true, keepOtherTrash: true })
  },
}
