import { Settings } from './settings.model.js'

const SITE = { key: 'site' }

// { hero: { title: 'x' }, contact: {} } → { 'hero.title': 'x' }  (arrays are leaves: when sent they replace the stored array)
// site.texts is a leaf too: the map that is sent replaces the stored one, so a text that was reset really goes away
const LEAVES = new Set(['site.texts'])
const flatten = (o, prefix = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined) continue
    if (v && typeof v === 'object' && !Array.isArray(v) && !LEAVES.has(prefix + k)) flatten(v, `${prefix}${k}.`, out)
    else out[prefix + k] = v
  }
  return out
}

export const settingsRepository = {
  // Always returns a document. Plain read; it is only written the very first time.
  async get() {
    return (await Settings.findOne(SITE))
      ?? Settings.findOneAndUpdate(SITE, { $setOnInsert: SITE }, { new: true, upsert: true, setDefaultsOnInsert: true })
        .catch(e => { if (e?.code === 11000) return Settings.findOne(SITE); throw e }) // two first reads at once
  },
  // Partial update: only the fields that were sent change. Counts as a content change (version bump).
  async update(patch) {
    const set = flatten(patch)
    if (!Object.keys(set).length) return this.get()
    return Settings.findOneAndUpdate(SITE, { $set: set, $inc: { contentVersion: 1 } }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true })
  },
  // Every content write outside the full save calls this, so a stale admin-panel save gets 409 instead of reverting it
  bumpVersion: () => Settings.updateOne(SITE, { $inc: { contentVersion: 1 } }, { upsert: true, setDefaultsOnInsert: true }),
  // Next free numeric property id, never one that was used before (atomic: two creates get different ids)
  raisePropertySeq: (n, session) => Settings.updateOne(SITE, { $max: { propertySeq: n } }, { upsert: true, setDefaultsOnInsert: true, session }),
  async nextPropertySeq(maxExisting) {
    await this.raisePropertySeq(maxExisting)
    return (await Settings.findOneAndUpdate(SITE, { $inc: { propertySeq: 1 } }, { new: true })).propertySeq
  },
}
