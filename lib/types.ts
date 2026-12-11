export interface Slide { image: string; alt: string }
export interface Reel { id: number; title: string; subtitle: string; videoUrl: string }
export interface Review { id: number; source: string; reviewer: string; reviewText: string; image: string; rating: number; photos: string[] }
export interface Faq { question: string; answer: string }
export interface PropertyItem {
  id: string; title: string; location: string; price: string; bedrooms: number; bathrooms: number
  images: string[]; description: string; amenities: string[]; faqs: Faq[]
  cardTitle: string; cardLocation: string; cardPrice: string; coverImage: string
  bookedDates: string[] // YYYY-MM-DD dates that are NOT available
  propertyType?: string // e.g. Farmhouse
  guests?: string // e.g. 12-25 Guests
  showPool?: boolean
  poolLabel?: string
  houseRules?: string[]
  hidden?: boolean // kept in admin but not shown on the website
  deletedAt?: string
  mapQuery?: string // address / place shown on Google map
  airbnbUrl?: string // same property on Airbnb
  mmtUrl?: string // on MakeMyTrip
  bookingUrl?: string // on Booking.com
  listings?: Listing[] // "Also on" links (Airbnb, MMT, …) — replaces the 3 fields above
  rooms?: RoomCategory[] // room categories of this hotel (none = the property is booked as a whole)
}
/** One room category of a hotel (Deluxe Room, Suite, …). A hotel can have many or just one. */
export interface RoomCategory {
  id: string // unique inside its property
  name: string; price: string // price as text, shown with "/ night"
  guests: string // e.g. "2 Adults + 1 Child"
  bed: string // e.g. "1 King Bed"
  size: string // e.g. "320 sq ft"
  description: string; images: string[]; amenities: string[]
  features?: string[] // short facts shown as tags on the room page, e.g. "1 Private Bathroom", "1 Private Balcony"
  hidden: boolean // kept in admin, not shown on the website
}
/** Brand shown in the header, footer, browser tab and admin panel */
export interface SiteSettings {
  name: string; tagline: string; logo: string; footerNote: string; instagram: string; email: string
  roomTypes: string[] // room types offered when adding rooms to any property (Standard, Deluxe, Super Deluxe…)
  maxGuests: number // largest choice in every "Number of guests" list (1–50)
  maxRooms: number // largest choice in every "Number of rooms" list (1–50)
  texts: Record<string, string> // the admin's own wording of fixed website texts, by key (see lib/texts.ts); a missing key = built-in text
  restaurant: RestaurantSettings
}
/** "In-house kitchen / restaurant" block shown under the rooms on the Rooms page */
export interface RestaurantSettings { show: boolean; title: string; text: string; timings: string; images: string[]; highlights: string[]; menu: MenuCategory[]; menuNote: string }
/** One part of the restaurant menu (Breakfast, Main Course…) with its dishes and prices */
export interface MenuCategory { name: string; items: MenuItem[] }
export interface MenuItem { name: string; price: string; note: string }
export interface Listing { platform: string; name: string; url: string; logo: string; hidden: boolean }
export interface Phone { number: string; whatsapp: string }
export interface ContactSettings { formTitle: string; formSubtitle: string; buttonText: string; successTitle: string; successMessage: string; phones: Phone[] }
export interface StayKindSettings { label: string; one: string; icon: string; points: string; color: string; soft: string; showTag: boolean }
export interface StayTypes { farm: StayKindSettings; hotel: StayKindSettings; splitSections: boolean }
export interface SiteContent {
  version?: string // set by the backend; sent back on save to detect conflicting edits
  nextPropertyId?: string // admin only (backend): id the next new property must use, so ids are never reused
  contact: ContactSettings
  site?: SiteSettings
  stayTypes?: StayTypes
  hero: { title: string; buttonText: string; buttonLink: string; slides: Slide[] }
  trustedBy: { title: string; reels: Reel[] }
  reviews: { title: string; items: Review[] }
  properties: PropertyItem[]
  trash?: PropertyItem[] // deleted properties, recoverable from admin
}
