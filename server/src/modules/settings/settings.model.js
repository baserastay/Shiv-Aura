// Site-wide content that is not a property: hero slideshow, "Trusted by" videos, guest reviews, contact form texts.
// Stored as ONE document (key: 'site').
import mongoose from 'mongoose'

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    contentVersion: { type: Number, default: 0 }, // bumped on every content change (conflict detection for the admin panel's full save)
    propertySeq: { type: Number, default: 0 }, // highest numeric property id ever used → ids are never reused after a permanent delete
    hero: {
      title: { type: String, default: '' },
      buttonText: { type: String, default: 'Explore Rooms' },
      buttonLink: { type: String, default: '/Gallery' },
      slides: [{ _id: false, image: String, alt: { type: String, default: '' } }],
    },
    trustedBy: {
      title: { type: String, default: '' },
      reels: [{ _id: false, id: Number, title: String, subtitle: String, videoUrl: String }],
    },
    reviews: {
      title: { type: String, default: 'What Our Guests Say' },
      items: [{ _id: false, id: Number, source: String, reviewer: String, reviewText: String, image: String, rating: { type: Number, min: 1, max: 5 }, photos: [String] }],
    },
    contact: {
      formTitle: { type: String, default: 'Send Us a Message' },
      formSubtitle: { type: String, default: '' },
      buttonText: { type: String, default: 'Send Us a Message' },
      successTitle: { type: String, default: 'Message Sent Successfully!' },
      successMessage: { type: String, default: '' },
      phones: [{ _id: false, number: String, whatsapp: String }],
    },
    // Brand: name, tagline, logo… (validated by Zod, see siteSchema)
    site: { type: mongoose.Schema.Types.Mixed, default: undefined },
    // Farmhouse / Hotel: tag + section texts and colours (validated by Zod, see stayTypesSchema)
    stayTypes: { type: mongoose.Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true, minimize: false },
)
settingsSchema.set('toJSON', { versionKey: false, transform: (_d, r) => { delete r._id; delete r.key; delete r.propertySeq; return r } })

export const Settings = mongoose.models.Settings || mongoose.model('Settings', settingsSchema)
