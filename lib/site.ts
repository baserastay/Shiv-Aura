import type { SiteSettings, SiteContent, MenuCategory } from './types'
import { cleanTexts } from './texts'

// Brand of the website. Everything here is editable in Admin → "Site & Brand";
// these values are only used until the admin saves their own.
export const SITE_DEFAULTS: SiteSettings = {
  name: 'Shiv-Aura',
  tagline: 'Comfortable rooms for every stay',
  logo: '/Images/ShivAura_logo.png',
  footerNote: "All rights reserved · Choudhary's Family",
  instagram: 'https://www.instagram.com/aravalifarms_ncr/',
  email: 'bookingfarmstay@gmail.com',
  roomTypes: ['Standard', 'Deluxe', 'Super Deluxe'],
  maxGuests: 10,
  maxRooms: 10,
  texts: {},
  restaurant: {
    show: true,
    title: 'In-House Kitchen & Restaurant',
    text: 'Freshly cooked meals are served from our in-house kitchen. Enjoy them in the restaurant or have them brought to your room.',
    timings: '',
    images: [],
    highlights: ['Breakfast, lunch & dinner', 'Freshly cooked to order', 'Served in the restaurant or in your room'],
    // SAMPLE menu: replace the dishes and prices in Admin → Site & Brand
    menu: [
      { name: "Breakfast", items: [{ name: "Aloo Paratha with Curd", price: "₹120", note: '' }, { name: "Poha", price: "₹80", note: '' }, { name: "Puri Bhaji", price: "₹110", note: '' }, { name: "Bread Omelette", price: "₹90", note: '' }, { name: "Tea / Coffee", price: "₹40", note: '' }] },
      { name: "Starters", items: [{ name: "Paneer Tikka", price: "₹260", note: '' }, { name: "Veg Pakora", price: "₹140", note: '' }, { name: "Hara Bhara Kebab", price: "₹200", note: '' }, { name: "French Fries", price: "₹120", note: '' }] },
      { name: "Main Course", items: [{ name: "Dal Tadka", price: "₹180", note: '' }, { name: "Dal Makhani", price: "₹220", note: '' }, { name: "Paneer Butter Masala", price: "₹280", note: '' }, { name: "Mix Veg", price: "₹200", note: '' }, { name: "Jeera Aloo", price: "₹160", note: '' }] },
      { name: "Rice & Breads", items: [{ name: "Steamed Rice", price: "₹110", note: '' }, { name: "Jeera Rice", price: "₹140", note: '' }, { name: "Veg Biryani", price: "₹220", note: '' }, { name: "Tawa Roti", price: "₹15", note: '' }, { name: "Butter Naan", price: "₹50", note: '' }] },
      { name: "Desserts & Drinks", items: [{ name: "Gulab Jamun (2 pcs)", price: "₹80", note: '' }, { name: "Ice Cream", price: "₹90", note: '' }, { name: "Lassi", price: "₹70", note: '' }, { name: "Fresh Lime Soda", price: "₹60", note: '' }, { name: "Mineral Water", price: "₹30", note: '' }] },
    ],
    menuNote: 'Prices are in ₹ and may change. Taxes extra as applicable.',
  },
}

const list = (v: unknown, fallback: string[], max: number) => (Array.isArray(v) ? v.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean).slice(0, max) : fallback)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
/** Saved menu made safe: unnamed dishes dropped, empty categories dropped */
const menuOf = (v: unknown, fallback: MenuCategory[]): MenuCategory[] => {
  if (!Array.isArray(v)) return fallback
  return v.filter(c => c && typeof c === 'object').slice(0, 20).map(c => ({
    name: str(c.name, 80),
    items: (Array.isArray(c.items) ? c.items : []).filter((i: any) => i && typeof i === 'object' && str(i.name, 120)).slice(0, 60)
      .map((i: any) => ({ name: str(i.name, 120), price: str(i.price, 40), note: str(i.note, 200) })),
  })).filter(c => c.name || c.items.length)
}
/** whole number between min and max, otherwise the fallback */
const intIn = (v: unknown, min: number, max: number, fallback: number) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback)
export const MAX_CHOICES = 50 // upper limit of maxGuests / maxRooms
const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v.trim() : fallback)

/** Saved brand settings merged over the defaults (an emptied name / logo falls back, never a blank header) */
export function siteOf(c?: Pick<SiteContent, 'site'> | null): SiteSettings {
  const s: Partial<SiteSettings> = c?.site ?? {}
  const r: Partial<SiteSettings['restaurant']> = (s.restaurant && typeof s.restaurant === 'object' ? s.restaurant : {})
  const R = SITE_DEFAULTS.restaurant
  return {
    restaurant: {
      show: typeof r.show === 'boolean' ? r.show : R.show,
      title: text(r.title, R.title),
      text: typeof r.text === 'string' ? r.text.trim() : R.text,
      timings: typeof r.timings === 'string' ? r.timings.trim() : R.timings,
      images: list(r.images, R.images, 12),
      highlights: list(r.highlights, R.highlights, 20),
      menu: menuOf(r.menu, R.menu),
      menuNote: typeof r.menuNote === 'string' ? r.menuNote.trim() : R.menuNote,
    },
    name: text(s.name, SITE_DEFAULTS.name),
    tagline: typeof s.tagline === 'string' ? s.tagline.trim() : SITE_DEFAULTS.tagline,
    logo: text(s.logo, SITE_DEFAULTS.logo),
    footerNote: typeof s.footerNote === 'string' ? s.footerNote.trim() : SITE_DEFAULTS.footerNote,
    // '' = the admin removed it on purpose (no Instagram button / no email shown)
    instagram: typeof s.instagram === 'string' ? s.instagram.trim() : SITE_DEFAULTS.instagram,
    email: typeof s.email === 'string' ? s.email.trim() : SITE_DEFAULTS.email,
    // the admin's own list (may be empty on purpose); names are trimmed, blanks and repeats dropped
    roomTypes: Array.isArray(s.roomTypes) ? Array.from(new Set(s.roomTypes.filter(x => typeof x === 'string').map(x => x.trim()).filter(Boolean))).slice(0, 20) : SITE_DEFAULTS.roomTypes,
    maxGuests: intIn(s.maxGuests, 1, MAX_CHOICES, SITE_DEFAULTS.maxGuests),
    maxRooms: intIn(s.maxRooms, 1, MAX_CHOICES, SITE_DEFAULTS.maxRooms),
    // the admin's own wording of fixed texts (Admin → Website Texts); unknown keys are dropped
    texts: cleanTexts(s.texts),
  }
}
