import mongoose from 'mongoose'
import { DATE_RE } from '../../utils/dates.js'

const faqSchema = new mongoose.Schema({ question: { type: String, maxlength: 500 }, answer: { type: String, maxlength: 3000 } }, { _id: false })

const listingSchema = new mongoose.Schema({
  platform: { type: String, default: 'custom', maxlength: 30 }, name: { type: String, default: '', maxlength: 60 },
  url: { type: String, default: '', maxlength: 1000 }, logo: { type: String, default: '', maxlength: 1000 }, hidden: { type: Boolean, default: false },
}, { _id: false })

// A room category of a hotel (Deluxe Room, Suite, …). A hotel can have many or just one.
const roomSchema = new mongoose.Schema({
  id: { type: String, required: true, maxlength: 40 },
  name: { type: String, default: '', maxlength: 120 }, price: { type: String, default: '', maxlength: 100 },
  guests: { type: String, default: '', maxlength: 60 }, bed: { type: String, default: '', maxlength: 80 }, size: { type: String, default: '', maxlength: 60 },
  description: { type: String, default: '', maxlength: 3000 },
  images: { type: [String], default: [] }, amenities: { type: [String], default: [] },
  features: { type: [String], default: [] }, // short facts shown as tags: "1 Private Bathroom"
  hidden: { type: Boolean, default: false },
}, { _id: false })

const propertySchema = new mongoose.Schema(
  {
    // Short public id used in website URLs (/property/1). Kept as a string to match the frontend.
    publicId: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    location: { type: String, default: '', trim: true, maxlength: 200 },
    price: { type: String, default: '', trim: true, maxlength: 100 },
    bedrooms: { type: Number, default: 0, min: 0, max: 100 },
    bathrooms: { type: Number, default: 0, min: 0, max: 100 },
    images: { type: [String], default: [] },
    description: { type: String, default: '', maxlength: 10000 },
    amenities: { type: [String], default: [] },
    faqs: { type: [faqSchema], default: [] },
    // Home-page card
    cardTitle: { type: String, default: '', maxlength: 200 },
    cardLocation: { type: String, default: '', maxlength: 200 },
    cardPrice: { type: String, default: '', maxlength: 100 },
    coverImage: { type: String, default: '' },
    // Tags under the title
    propertyType: { type: String, default: 'Farmhouse', maxlength: 60 },
    guests: { type: String, default: '', maxlength: 60 },
    showPool: { type: Boolean, default: false },
    poolLabel: { type: String, default: 'Swimming Pool', maxlength: 60 },
    houseRules: { type: [String], default: [] },
    mapQuery: { type: String, default: '', maxlength: 300 },
    // Same property on other booking platforms
    airbnbUrl: { type: String, default: '', maxlength: 1000 },
    mmtUrl: { type: String, default: '', maxlength: 1000 },
    bookingUrl: { type: String, default: '', maxlength: 1000 },
    listings: { type: [listingSchema], default: undefined },
    rooms: { type: [roomSchema], default: [] },
    // Availability: nights that are NOT available (YYYY-MM-DD)
    bookedDates: { type: [{ type: String, match: DATE_RE }], default: [] },
    // Visibility & ordering
    hidden: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, index: true },
    deletedAt: { type: Date, default: null, index: true }, // set = in Recovery
  },
  { timestamps: true },
)

// The frontend expects `id` = public id and no Mongo internals
propertySchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret.publicId
    delete ret._id; delete ret.publicId; delete ret.order
    if (!ret.deletedAt) delete ret.deletedAt
    if (Array.isArray(ret.bookedDates)) ret.bookedDates = [...new Set(ret.bookedDates)].sort()
    return ret
  },
})

export const Property = mongoose.models.Property || mongoose.model('Property', propertySchema)
