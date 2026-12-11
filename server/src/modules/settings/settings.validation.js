import { z } from 'zod'
import { mediaUrl, requiredMediaUrl, linkUrl } from '../../utils/url.js'

const s = (max, d = '') => z.string().trim().max(max).default(d)

export const heroSchema = z.object({
  title: s(200), buttonText: s(60, 'Explore Rooms'), buttonLink: linkUrl('/Gallery'),
  slides: z.array(z.object({ image: requiredMediaUrl, alt: s(300) })).max(50).default([]),
})
export const trustedBySchema = z.object({
  title: s(200),
  reels: z.array(z.object({ id: z.coerce.number(), title: s(200), subtitle: s(200), videoUrl: requiredMediaUrl })).max(50).default([]),
})
export const reviewsSchema = z.object({
  title: s(200, 'What Our Guests Say'),
  items: z.array(z.object({
    id: z.coerce.number(), source: s(60), reviewer: s(100), reviewText: s(3000), image: mediaUrl.default(''),
    rating: z.coerce.number().int().min(1).max(5).catch(5), photos: z.array(mediaUrl).max(30).default([]),
  })).max(100).default([]),
})
export const contactSchema = z.object({
  formTitle: s(200, 'Send Us a Message'), formSubtitle: s(300), buttonText: s(60, 'Send Us a Message'),
  successTitle: s(200, 'Message Sent Successfully!'), successMessage: s(1000),
  phones: z.array(z.object({ number: s(30), whatsapp: z.string().trim().regex(/^\d{0,15}$/, 'WhatsApp number must be digits only').default('') })).max(10).default([]),
})

// Brand shown in the header, footer, browser tab and admin panel. An emptied name / logo falls back to the default.
export const SITE_DEFAULTS = { name: 'Shiv-Aura', tagline: 'Comfortable rooms for every stay', logo: '/Images/ShivAura_logo.png', footerNote: "All rights reserved · Choudhary's Family", instagram: 'https://www.instagram.com/aravalifarms_ncr/', email: 'bookingfarmstay@gmail.com', roomTypes: ['Standard', 'Deluxe', 'Super Deluxe'], maxGuests: 10, maxRooms: 10, restaurant: { show: true, title: 'In-House Kitchen & Restaurant', text: 'Freshly cooked meals are served from our in-house kitchen. Enjoy them in the restaurant or have them brought to your room.', timings: '', images: [], highlights: ['Breakfast, lunch & dinner', 'Freshly cooked to order', 'Served in the restaurant or in your room'], menuNote: 'Prices are in ₹ and may change. Taxes extra as applicable.',
  /* SAMPLE menu: replaced by the admin's own in Admin → Site & Brand */ menu: [{"name": "Breakfast", "items": [{"name": "Aloo Paratha with Curd", "price": "₹120", "note": ""}, {"name": "Poha", "price": "₹80", "note": ""}, {"name": "Puri Bhaji", "price": "₹110", "note": ""}, {"name": "Bread Omelette", "price": "₹90", "note": ""}, {"name": "Tea / Coffee", "price": "₹40", "note": ""}]}, {"name": "Starters", "items": [{"name": "Paneer Tikka", "price": "₹260", "note": ""}, {"name": "Veg Pakora", "price": "₹140", "note": ""}, {"name": "Hara Bhara Kebab", "price": "₹200", "note": ""}, {"name": "French Fries", "price": "₹120", "note": ""}]}, {"name": "Main Course", "items": [{"name": "Dal Tadka", "price": "₹180", "note": ""}, {"name": "Dal Makhani", "price": "₹220", "note": ""}, {"name": "Paneer Butter Masala", "price": "₹280", "note": ""}, {"name": "Mix Veg", "price": "₹200", "note": ""}, {"name": "Jeera Aloo", "price": "₹160", "note": ""}]}, {"name": "Rice & Breads", "items": [{"name": "Steamed Rice", "price": "₹110", "note": ""}, {"name": "Jeera Rice", "price": "₹140", "note": ""}, {"name": "Veg Biryani", "price": "₹220", "note": ""}, {"name": "Tawa Roti", "price": "₹15", "note": ""}, {"name": "Butter Naan", "price": "₹50", "note": ""}]}, {"name": "Desserts & Drinks", "items": [{"name": "Gulab Jamun (2 pcs)", "price": "₹80", "note": ""}, {"name": "Ice Cream", "price": "₹90", "note": ""}, {"name": "Lassi", "price": "₹70", "note": ""}, {"name": "Fresh Lime Soda", "price": "₹60", "note": ""}, {"name": "Mineral Water", "price": "₹30", "note": ""}]}] } }
const orDefault = (schema, d) => z.preprocess(v => (typeof v === 'string' && !v.trim() ? undefined : v), schema.default(d))
const httpLink = z.string().trim().max(500).refine(v => v === '' || /^https?:\/\//i.test(v), 'Link must start with https://')
const siteFields = {
  name: orDefault(z.string().trim().max(60), SITE_DEFAULTS.name),
  tagline: s(160, SITE_DEFAULTS.tagline),
  logo: orDefault(mediaUrl, SITE_DEFAULTS.logo),
  footerNote: s(200, SITE_DEFAULTS.footerNote),
  instagram: httpLink.default(SITE_DEFAULTS.instagram), // '' = removed on purpose
  email: z.string().trim().max(254).refine(v => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email').default(SITE_DEFAULTS.email),
  // room types offered when adding rooms to a property (admin can rename, add, remove)
  roomTypes: z.array(z.string().trim().min(1).max(60)).max(20).default(SITE_DEFAULTS.roomTypes),
  // largest choice in the "Number of guests" / "Number of rooms" lists of every form
  maxGuests: z.coerce.number().int().min(1).max(50).default(SITE_DEFAULTS.maxGuests),
  maxRooms: z.coerce.number().int().min(1).max(50).default(SITE_DEFAULTS.maxRooms),
  // the admin's own wording of fixed website texts: { key: text } (the keys and built-in texts are listed in the website's lib/texts.ts).
  // Keys become field names in the database, so only letters, digits and _ are allowed.
  texts: z.record(z.string().max(80).regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Text keys may only contain letters, digits and _'), z.string().trim().max(600)).default({})
    .refine(o => Object.keys(o).length <= 300, 'Too many texts (300 at most)'),
  // "In-house kitchen / restaurant" block under the rooms on the Rooms page
  restaurant: z.object({
    show: z.boolean().default(true),
    title: orDefault(z.string().trim().max(120), SITE_DEFAULTS.restaurant.title),
    text: s(2000, SITE_DEFAULTS.restaurant.text),
    timings: s(200),
    images: z.array(mediaUrl).max(12).default([]),
    highlights: z.array(z.string().trim().min(1).max(120)).max(20).default(SITE_DEFAULTS.restaurant.highlights),
    // full menu with prices, opened from the block's button
    menu: z.array(z.object({ name: s(80), items: z.array(z.object({ name: z.string().trim().min(1).max(120), price: s(40), note: s(200) })).max(60).default([]) })).max(20).default(SITE_DEFAULTS.restaurant.menu),
    menuNote: s(300, SITE_DEFAULTS.restaurant.menuNote),
  }).default({}),
}
export const siteSchema = z.object(siteFields)

const hex = d => z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Colour must look like #1f6b3a').catch(d).default(d)
const stayKindFields = d => z.object({
  label: s(40, d.label), one: s(40, d.one), icon: s(16, d.icon), points: s(300, d.points),
  color: hex(d.color), soft: hex(d.soft), showTag: z.boolean().default(true),
})
const stayKind = d => stayKindFields(d).default({})
export const STAY_DEFAULTS = {
  farm: { label: 'Farmhouses', one: 'Farmhouse', icon: '🏡', points: 'Whole villa just for you · Private pool & lawn · Groups, parties, weekends', color: '#1f6b3a', soft: '#e8f3ec' },
  hotel: { label: 'Hotels', one: 'Hotel', icon: '🏨', points: 'Choose your room category · Daily housekeeping · Couples, families, work trips', color: '#a16207', soft: '#fbf3e2' },
}
export const stayTypesSchema = z.object({
  farm: stayKind(STAY_DEFAULTS.farm), hotel: stayKind(STAY_DEFAULTS.hotel),
  splitSections: z.boolean().default(true),
})

// PATCH: deep-partial. A field that is not sent is left alone (.partial() adds no defaults); a sent array replaces the stored one.
export const updateSettingsBody = z.object({
  site: z.object(siteFields).partial().optional(),
  hero: heroSchema.partial().optional(), trustedBy: trustedBySchema.partial().optional(), reviews: reviewsSchema.partial().optional(), contact: contactSchema.partial().optional(),
  stayTypes: z.object({
    farm: stayKindFields(STAY_DEFAULTS.farm).partial().optional(), hotel: stayKindFields(STAY_DEFAULTS.hotel).partial().optional(),
    splitSections: z.boolean().optional(),
  }).optional(),
}).strict()
