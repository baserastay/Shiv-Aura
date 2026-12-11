import { Enquiry } from './enquiry.model.js'

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const enquiryRepository = {
  create: d => Enquiry.create(d),
  findByDedupeKey: dedupeKey => Enquiry.findOne({ dedupeKey }),
  // after the window the same form may be stored again
  releaseDedupeKeys: (dedupeKey, before) => Enquiry.updateMany({ dedupeKey, createdAt: { $lt: before } }, { $unset: { dedupeKey: 1 } }, { timestamps: false }),
  findById: id => Enquiry.findById(id),
  update: (id, patch) => Enquiry.findByIdAndUpdate(id, patch, { new: true, runValidators: true }),
  delete: id => Enquiry.findByIdAndDelete(id),
  count: (f = {}) => Enquiry.countDocuments(f),
  async list({ status, search, page, limit }) {
    const filter = {}
    if (status) filter.status = status
    if (search) { const rx = new RegExp(escape(search), 'i'); filter.$or = [{ name: rx }, { phone: rx }, { email: rx }, { propertyTitle: rx }, { message: rx }] }
    const [items, total] = await Promise.all([Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Enquiry.countDocuments(filter)])
    return { items, total }
  },
}
