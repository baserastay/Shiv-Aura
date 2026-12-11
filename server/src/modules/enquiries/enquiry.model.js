import mongoose from 'mongoose'

export const ENQUIRY_STATUSES = ['new', 'contacted', 'closed']

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    propertyId: { type: String, maxlength: 20, index: true },
    propertyTitle: { type: String, maxlength: 200 },
    roomType: { type: String, maxlength: 120 }, // room category the guest picked (hotels)
    checkIn: String,
    checkOut: String,
    guests: { type: String, maxlength: 30 },
    rooms: { type: String, maxlength: 10 }, // number of rooms the guest asked for
    message: { type: String, maxlength: 3000 },
    source: { type: String, enum: ['property', 'contact', 'search', 'other'], default: 'other' },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new', index: true },
    adminNote: { type: String, maxlength: 2000 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set if a logged-in user sent it
    dedupeKey: String, // hash of the form's content; kept for 10 minutes so a double submit isn't stored twice
  },
  { timestamps: true },
)
enquirySchema.index({ createdAt: -1 })
enquirySchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } })
enquirySchema.set('toJSON', { versionKey: false, transform: (_d, r) => { r.id = String(r._id); delete r._id; delete r.dedupeKey; return r } })

export const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema)
