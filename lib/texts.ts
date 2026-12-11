// Every fixed word of the public website, in one list. Each entry is editable in Admin → "Website Texts";
// the `default` is used until the admin saves their own wording (an emptied field falls back to it too).
// Saved values live in content.site.texts as { key: text }.
//
// Adding a text: add an entry here, then use t('your_key') in the component (see useText in lib/useContent.ts).
// Keys: letters, digits and _ only (they are stored as field names).

export interface TextDef {
  key: string
  /** page / section name shown as a card in Admin */
  group: string
  /** plain-language description of where the text appears (mentions the {placeholders} it may contain) */
  label: string
  default: string
  /** long text: edited in a bigger box */
  long?: boolean
}

export const TEXT_MAX = 600

const G_MENU = 'Menu & footer'
const G_HOME = 'Home page'
const G_ROOMS = 'Rooms page'
const G_SEARCH = 'Rooms page – date search'
const G_REST = 'Restaurant block'
const G_ROOM = 'Room page'
const G_FORMS = 'Booking forms (shared by all forms)'
const G_ERRORS = 'Booking forms – messages'
const G_CONTACT = 'Contact page'
const G_WHY = 'Contact page – "Why us" cards'
const G_POLICY = 'Contact page – cancellation policy'
const G_SYSTEM = 'Not-found & error pages'

export const TEXTS = [
  // ── Menu & footer ────────────────────────────────────────────────────────────
  { key: 'nav_home', group: G_MENU, label: 'Menu link: Home (phone menu and footer)', default: 'Home' },
  { key: 'nav_rooms', group: G_MENU, label: 'Menu link: Rooms page (header, phone menu and footer)', default: 'Book Now' },
  { key: 'nav_contact', group: G_MENU, label: 'Menu link: Contact page (header, phone menu and footer)', default: 'Contact Us' },
  { key: 'nav_menu_title', group: G_MENU, label: 'Phone menu: title at the top', default: 'Menu' },
  { key: 'nav_call_button', group: G_MENU, label: 'Phone menu: call button', default: '📞 Call' },
  { key: 'nav_whatsapp_button', group: G_MENU, label: 'Phone menu: WhatsApp button', default: '💬 WhatsApp' },
  { key: 'footer_links_title', group: G_MENU, label: 'Footer: heading above the page links', default: 'Quick Links' },
  { key: 'footer_contact_title', group: G_MENU, label: 'Footer: heading above WhatsApp / Call / Instagram', default: 'Get in touch' },
  { key: 'footer_call', group: G_MENU, label: 'Footer: call link', default: 'Call' },
  { key: 'footer_instagram', group: G_MENU, label: 'Footer: Instagram link', default: 'Instagram' },
  { key: 'footer_admin', group: G_MENU, label: 'Footer of the Contact page: button to the admin panel', default: 'Go to Admin' },
  { key: 'word_whatsapp', group: G_MENU, label: 'The word on WhatsApp links / buttons (footer, "message sent" window, room page)', default: 'WhatsApp' },

  // ── Home page ────────────────────────────────────────────────────────────────
  { key: 'home_rooms_title', group: G_HOME, label: 'Heading above the room cards', default: 'Our Rooms' },
  { key: 'home_scroll_hint', group: G_HOME, label: 'Small line at the bottom of the big photo', default: 'Scroll Down to explore' },
  { key: 'reviews_intro', group: G_HOME, label: 'Line under the guest reviews heading', default: 'Hear authentic stories and experiences shared by our happy guests. Their words reflect the memorable moments we strive to create every day.', long: true },

  // ── Rooms page ───────────────────────────────────────────────────────────────
  { key: 'rooms_title', group: G_ROOMS, label: 'Big heading at the top of the Rooms page', default: 'Our Rooms' },
  { key: 'rooms_check_button', group: G_ROOMS, label: 'Button on every room card (home page and Rooms page)', default: 'Check Availability' },
  { key: 'rooms_unavailable', group: G_ROOMS, label: 'Red tag on the room cards when the searched dates are fully booked', default: 'Not available for your dates' },
  { key: 'rooms_empty', group: G_ROOMS, label: 'Shown instead of the room cards when no room is set up yet', default: 'Our rooms will be listed here soon.' },
  { key: 'rooms_loading', group: G_ROOMS, label: 'Shown while the room cards are loading', default: 'Loading rooms…' },

  // ── Rooms page – date search ─────────────────────────────────────────────────
  { key: 'search_button', group: G_SEARCH, label: 'Search button', default: 'Search' },
  { key: 'search_one_night', group: G_SEARCH, label: 'Result line: length of a 1-night stay. {count} = number of nights', default: '{count} night' },
  { key: 'search_nights', group: G_SEARCH, label: 'Result line: length of a longer stay. {count} = number of nights', default: '{count} nights' },
  { key: 'search_available', group: G_SEARCH, label: 'Result line: rooms are free (no number of guests chosen)', default: 'Rooms are available for these dates — choose your room below' },
  { key: 'search_available_guests', group: G_SEARCH, label: 'Result line: rooms are free (number of guests chosen). {guests} = for example "2 guests"', default: 'Rooms are available for these dates for {guests} — choose your room below' },
  { key: 'search_full', group: G_SEARCH, label: 'Result line: fully booked (no number of guests chosen)', default: 'We are fully booked for these dates — try other dates' },
  { key: 'search_full_guests', group: G_SEARCH, label: 'Result line: fully booked (number of guests chosen)', default: 'We are fully booked for these dates and group size — try other dates' },
  { key: 'search_clear', group: G_SEARCH, label: 'Button that clears the search', default: 'Clear search' },
  { key: 'search_err_both', group: G_SEARCH, label: 'Message: no dates chosen', default: 'Please select your check-in and check-out dates.' },
  { key: 'search_err_checkin', group: G_SEARCH, label: 'Message: check-in date missing', default: 'Please select a check-in date.' },
  { key: 'search_err_checkout', group: G_SEARCH, label: 'Message: check-out date missing', default: 'Please select a check-out date.' },
  { key: 'search_err_invalid', group: G_SEARCH, label: 'Message: a date is not valid', default: 'Please enter valid dates.' },
  { key: 'search_err_past', group: G_SEARCH, label: 'Message: check-in date is in the past', default: 'Check-in date cannot be in the past.' },
  { key: 'search_err_order', group: G_SEARCH, label: 'Message: check-out is not after check-in', default: 'Check-out date must be after the check-in date.' },
  { key: 'search_err_far', group: G_SEARCH, label: 'Message: dates more than 2 years ahead', default: 'Bookings can be made up to 2 years in advance only.' },
  { key: 'search_err_long', group: G_SEARCH, label: 'Message: stay longer than 60 nights', default: 'Maximum stay is 60 nights. For longer stays please contact us.' },

  // ── Restaurant block ─────────────────────────────────────────────────────────
  { key: 'rest_kicker', group: G_REST, label: 'Small word above the restaurant heading', default: 'Dining' },
  { key: 'rest_menu_button', group: G_REST, label: 'Button that opens the menu', default: 'View Full Menu' },
  { key: 'rest_menu_title', group: G_REST, label: 'Heading of the menu window', default: 'Our Menu' },
  { key: 'rest_ask_button', group: G_REST, label: 'Button to the Contact page (bottom of the menu window, or instead of the menu button when there is no menu)', default: 'Ask about meals' },

  // ── Room page ────────────────────────────────────────────────────────────────
  { key: 'room_back', group: G_ROOM, label: 'Link back to the Rooms page (top left)', default: 'Back to Rooms' },
  { key: 'room_more_photos', group: G_ROOM, label: 'Over the third photo when there are more. {count} = number of further photos', default: '+{count} More' },
  { key: 'room_view_photos', group: G_ROOM, label: 'Button that opens all photos', default: 'View photos' },
  { key: 'room_about', group: G_ROOM, label: 'Heading above the room description', default: 'About the Room' },
  { key: 'room_amenities', group: G_ROOM, label: 'Heading above the amenities', default: 'Amenities & Features' },
  { key: 'room_rules', group: G_ROOM, label: 'Heading above the house rules', default: 'House Rules' },
  { key: 'room_faqs', group: G_ROOM, label: 'Heading above the questions & answers', default: 'Frequently Asked Questions' },
  { key: 'avail_title', group: G_ROOM, label: 'Heading of the availability calendar', default: 'Availability' },
  { key: 'avail_free', group: G_ROOM, label: 'Calendar: word next to the green box', default: 'Available' },
  { key: 'avail_booked', group: G_ROOM, label: 'Calendar: word next to the red box', default: 'Booked' },
  { key: 'room_selected_badge', group: G_ROOM, label: 'Enquiry form: small word above the chosen hotel / room', default: 'SELECTED' },
  { key: 'room_selected_room', group: G_ROOM, label: 'Enquiry form: label of the chosen room', default: 'Selected Room' },
  { key: 'room_message_placeholder', group: G_ROOM, label: 'Enquiry form: grey hint inside the Message box', default: 'Tell us about your requirements...' },
  { key: 'room_sending', group: G_ROOM, label: 'Enquiry form: on the button while the message is being sent', default: 'Sending…' },
  { key: 'room_dates_clash', group: G_ROOM, label: 'Enquiry form: note when the chosen dates are already booked. {dates} = the booked days', default: 'These dates look unavailable (booked: {dates}). You can still send your enquiry and we will suggest the closest free dates.', long: true },
  { key: 'dialog_close', group: G_ROOM, label: '"Message sent" window: Close button (room page and Contact page)', default: 'Close' },
  { key: 'photo_loading', group: G_ROOM, label: 'Photo viewer: while a photo loads', default: 'Loading...' },
  { key: 'photo_hint', group: G_ROOM, label: 'Photo viewer: hint at the bottom', default: 'Use arrow keys to navigate' },
  { key: 'room_loading', group: G_ROOM, label: 'Shown while the page is loading', default: 'Loading…' },
  { key: 'room_notfound_title', group: G_ROOM, label: 'Page no longer available: heading', default: 'Property not found' },
  { key: 'room_notfound_text', group: G_ROOM, label: 'Page no longer available: text', default: 'This page is no longer available. Have a look at our rooms.' },
  { key: 'room_notfound_button', group: G_ROOM, label: 'Page no longer available: button to the Rooms page', default: 'See our rooms' },
  { key: 'room_loadfail_title', group: G_ROOM, label: 'Page could not load: heading', default: "We couldn't load this right now" },
  { key: 'room_loadfail_text', group: G_ROOM, label: 'Page could not load: text', default: 'Please check your connection and try again. You can also call or WhatsApp us and we will share the details.', long: true },
  { key: 'room_retry', group: G_ROOM, label: 'Page could not load: retry button', default: 'Retry' },
  { key: 'room_call', group: G_ROOM, label: 'Page could not load: call button. {phone} = your phone number', default: 'Call {phone}' },
  // the plain "whole property" page (only when the hotel has no room types at all)
  { key: 'room_about_property', group: G_ROOM, label: 'Hotel without room types: heading above the description', default: 'About This Property' },
  { key: 'room_selected_property', group: G_ROOM, label: 'Hotel without room types: enquiry form label of the chosen hotel', default: 'Selected Property' },
  { key: 'room_types_count', group: G_ROOM, label: 'Hotel without a chosen room: tag with the number of room types. {count} = number', default: '{count} Room Types' },
  { key: 'room_tag_rooms', group: G_ROOM, label: 'Hotel without a chosen room: tag with the number of rooms. {count} = number', default: '{count} Rooms' },
  { key: 'room_tag_bedrooms', group: G_ROOM, label: 'Hotel without room types: tag with the number of bedrooms. {count} = number', default: '{count} Bedrooms' },
  { key: 'room_tag_bathrooms', group: G_ROOM, label: 'Hotel without room types: tag with the number of bathrooms. {count} = number', default: '{count} Bathrooms' },
  { key: 'room_location_title', group: G_ROOM, label: 'Hotel without room types: heading of the location card', default: 'Location' },
  { key: 'room_location_none', group: G_ROOM, label: 'Hotel without room types: shown when no address is set', default: 'Location on request' },
  { key: 'room_map_soon', group: G_ROOM, label: 'Hotel without room types: shown when there is no map', default: 'Map coming soon' },

  // ── Booking forms (shared) ───────────────────────────────────────────────────
  { key: 'form_checkin', group: G_FORMS, label: 'Label: check-in date (Rooms search, room enquiry form, contact form)', default: 'Check-in Date' },
  { key: 'form_checkout', group: G_FORMS, label: 'Label: check-out date (Rooms search, room enquiry form, contact form)', default: 'Check-out Date' },
  { key: 'form_guests', group: G_FORMS, label: 'Label: number of guests (all three forms)', default: 'Number of Guests' },
  { key: 'form_guests_placeholder', group: G_FORMS, label: 'Number of guests: first, empty choice', default: 'Select guests' },
  { key: 'form_guest_one', group: G_FORMS, label: 'Number of guests: the choice for one guest', default: '1 Guest' },
  { key: 'form_guest_many', group: G_FORMS, label: 'Number of guests: the other choices. {count} = number', default: '{count} Guests' },
  { key: 'form_rooms', group: G_FORMS, label: 'Label: number of rooms (all three forms)', default: 'Number of Rooms' },
  { key: 'form_rooms_placeholder', group: G_FORMS, label: 'Number of rooms: first, empty choice', default: 'Select rooms' },
  { key: 'form_room_one', group: G_FORMS, label: 'Number of rooms: the choice for one room', default: '1 Room' },
  { key: 'form_room_many', group: G_FORMS, label: 'Number of rooms: the other choices. {count} = number', default: '{count} Rooms' },
  { key: 'form_name', group: G_FORMS, label: 'Label: name (room enquiry form and contact form)', default: 'Full Name' },
  { key: 'form_name_placeholder', group: G_FORMS, label: 'Name: grey hint inside the field', default: 'Enter your full name' },
  { key: 'form_phone', group: G_FORMS, label: 'Label: phone number (room enquiry form, contact form and the bar at the top of the Contact page)', default: 'Phone Number' },
  { key: 'form_phone_placeholder', group: G_FORMS, label: 'Phone number: grey hint inside the field', default: 'Enter 10-digit phone number' },
  { key: 'form_email', group: G_FORMS, label: 'Label: email (room enquiry form and contact form)', default: 'Email Address' },
  { key: 'form_email_placeholder', group: G_FORMS, label: 'Email: grey hint inside the field', default: 'Enter your email address' },
  { key: 'form_message', group: G_FORMS, label: 'Label: message (room enquiry form and contact form)', default: 'Message' },

  // ── Booking forms – messages ─────────────────────────────────────────────────
  { key: 'err_name_room', group: G_ERRORS, label: 'Room enquiry form: name missing', default: 'Please enter your name' },
  { key: 'err_name_contact', group: G_ERRORS, label: 'Contact form: name missing', default: 'Name is required' },
  { key: 'err_phone_required', group: G_ERRORS, label: 'Phone number missing', default: 'Phone number is required' },
  { key: 'err_phone_invalid', group: G_ERRORS, label: 'Phone number is not 10 digits', default: 'Phone number must be exactly 10 digits' },
  { key: 'err_email_required', group: G_ERRORS, label: 'Email missing', default: 'Email is required' },
  { key: 'err_email_invalid', group: G_ERRORS, label: 'Email is not valid', default: 'Please enter a valid email address' },
  { key: 'err_checkin_required', group: G_ERRORS, label: 'Check-in date missing', default: 'Check-in date is required' },
  { key: 'err_checkin_past', group: G_ERRORS, label: 'Check-in date is in the past', default: 'Check-in date cannot be in the past' },
  { key: 'err_checkout_required', group: G_ERRORS, label: 'Check-out date missing', default: 'Check-out date is required' },
  { key: 'err_checkout_order', group: G_ERRORS, label: 'Check-out is not after check-in', default: 'Check-out date must be after check-in date' },
  { key: 'send_failed', group: G_ERRORS, label: 'The message could not be sent. {phone} = your phone number (a call link), {whatsapp} = the WhatsApp link below', default: "Sorry, we couldn't send your message right now. Please try again, or reach us directly: call {phone} or {whatsapp}.", long: true },
  { key: 'send_failed_whatsapp', group: G_ERRORS, label: 'The message could not be sent: words of the WhatsApp link', default: 'WhatsApp us' },

  // ── Contact page ─────────────────────────────────────────────────────────────
  { key: 'contact_title', group: G_CONTACT, label: 'Big heading at the top', default: 'Contact us ...' },
  { key: 'contact_explore_button', group: G_CONTACT, label: 'Button under the heading (opens the Rooms page)', default: 'Explore Properties' },
  { key: 'contact_quick_name', group: G_CONTACT, label: 'Bar at the top: name label', default: 'Your Name' },
  { key: 'contact_quick_name_placeholder', group: G_CONTACT, label: 'Bar at the top: grey hint in the name field', default: 'Enter your name' },
  { key: 'contact_quick_email', group: G_CONTACT, label: 'Bar at the top: email label', default: 'Your Email' },
  { key: 'contact_quick_email_placeholder', group: G_CONTACT, label: 'Bar at the top: grey hint in the email field', default: 'your@email.com' },
  { key: 'contact_quick_phone_placeholder', group: G_CONTACT, label: 'Bar at the top: grey hint in the phone field', default: '10-digit mobile number' },
  { key: 'contact_quick_interest', group: G_CONTACT, label: 'Bar at the top: label of the "interested in" list (it offers your room types, then the two choices below)', default: "I'm interested in" },
  { key: 'contact_quick_select', group: G_CONTACT, label: 'Bar at the top: first, empty choice of the list', default: 'Select...' },
  { key: 'contact_interest_general', group: G_CONTACT, label: 'Bar at the top: choice 1 after the room types', default: 'General inquiry' },
  { key: 'contact_interest_other', group: G_CONTACT, label: 'Bar at the top: choice 2 after the room types', default: 'Other' },
  { key: 'contact_quick_button', group: G_CONTACT, label: 'Bar at the top: button', default: 'Get in touch' },
  { key: 'contact_property', group: G_CONTACT, label: 'Form: label of the hotel list (only shown when there is more than one)', default: 'Select Property' },
  { key: 'contact_property_placeholder', group: G_CONTACT, label: 'Form: first, empty choice of the hotel list', default: 'Select a property' },
  { key: 'contact_room_type', group: G_CONTACT, label: 'Form: label of the room type list', default: 'Room Type' },
  { key: 'contact_room_any', group: G_CONTACT, label: 'Form: first choice of the room type list (several room types)', default: 'Any room type' },
  { key: 'contact_room_select', group: G_CONTACT, label: 'Form: first choice of the room type list (one room type)', default: 'Select a room type' },
  { key: 'contact_message_placeholder', group: G_CONTACT, label: 'Form: grey hint inside the Message box', default: 'Tell us about your requirements, number of guests, or any special requests (optional)...', long: true },
  { key: 'contact_sending', group: G_CONTACT, label: 'Form: on the button while the message is being sent', default: 'Sending Message...' },
  { key: 'loc_title', group: G_CONTACT, label: 'Map block: heading. {name} = your brand name', default: 'Find {name}' },
  { key: 'loc_open_maps', group: G_CONTACT, label: 'Map block: link that opens Google Maps', default: 'Open in Google Maps ↗' },

  // ── Contact page – "Why us" cards ────────────────────────────────────────────
  { key: 'why_title', group: G_WHY, label: 'Heading above the four cards. {name} = your brand name', default: 'Why {name}?' },
  { key: 'why_1_title', group: G_WHY, label: 'Card 1: heading', default: 'Book now, pay at the property' },
  { key: 'why_1_text', group: G_WHY, label: 'Card 1: text', default: 'FREE cancellation on most stays' },
  { key: 'why_2_title', group: G_WHY, label: 'Card 2: heading', default: '100+ bookings on Every Month' },
  { key: 'why_2_text', group: G_WHY, label: 'Card 2: text. {name} = your brand name', default: 'Get a trusted stay with {name}' },
  { key: 'why_3_title', group: G_WHY, label: 'Card 3: heading', default: '3 room categories' },
  { key: 'why_3_text', group: G_WHY, label: 'Card 3: text', default: 'Standard, Deluxe and Super Deluxe rooms for every budget' },
  { key: 'why_4_title', group: G_WHY, label: 'Card 4: heading', default: 'Trusted 24/7 customer service you can rely on' },
  { key: 'why_4_text', group: G_WHY, label: 'Card 4: text', default: "We're always here to help" },

  // ── Contact page – cancellation policy ───────────────────────────────────────
  { key: 'policy_title', group: G_POLICY, label: 'Heading of the section', default: 'Cancellation Policy' },
  { key: 'policy_1_title', group: G_POLICY, label: 'Card 1: heading', default: 'Free Cancellation' },
  { key: 'policy_1_text', group: G_POLICY, label: 'Card 1: text', default: 'Guests will receive a 100% refund on full Payment', long: true },
  { key: 'policy_2_title', group: G_POLICY, label: 'Card 2: heading', default: 'No Token Refund' },
  { key: 'policy_2_text', group: G_POLICY, label: 'Card 2: text', default: 'The token amount is non-refundable, but you can check in on another day completely free of charge.', long: true },
  { key: 'policy_notes_title', group: G_POLICY, label: 'Heading of the note box', default: 'Important Notes' },
  { key: 'policy_notes_text', group: G_POLICY, label: 'Note box: text when a booking email is set in Site & Brand. {email} = that email', default: 'After receiving your query, we will call you to take confirmation. Once the token amount is received, we will share an official booking confirmation with all the details through our official email ID: {email}.', long: true },
  { key: 'policy_notes_text_no_email', group: G_POLICY, label: 'Note box: text when no booking email is set', default: 'After receiving your query, we will call you to take confirmation. Once the token amount is received, we will share an official booking confirmation with all the details.', long: true },

  // ── Not-found & error pages ──────────────────────────────────────────────────
  { key: 'nf_title', group: G_SYSTEM, label: 'Page not found: heading', default: "We couldn't find that page" },
  { key: 'nf_text', group: G_SYSTEM, label: 'Page not found: text', default: 'The page or room you are looking for may have been moved or is no longer available.', long: true },
  { key: 'nf_rooms_button', group: G_SYSTEM, label: 'Page not found: button to the Rooms page', default: 'See all rooms' },
  { key: 'nf_tab_title', group: G_SYSTEM, label: 'Page not found: browser-tab title (your brand name is added after it)', default: 'Page not found' },
  { key: 'err_title', group: G_SYSTEM, label: 'Something failed: heading', default: 'Something went wrong' },
  { key: 'err_text', group: G_SYSTEM, label: 'Something failed: text', default: 'This page could not be shown right now. Please try again in a moment.', long: true },
  { key: 'err_retry', group: G_SYSTEM, label: 'Something failed: retry button', default: 'Try again' },
  { key: 'sys_home_button', group: G_SYSTEM, label: 'Both pages: button to the home page', default: 'Home' },
  { key: 'sys_contact_button', group: G_SYSTEM, label: 'Both pages: button to the Contact page', default: 'Contact us' },
] as const satisfies readonly TextDef[]

export type TextKey = (typeof TEXTS)[number]['key']
export type TextMap = Record<string, string>

const DEFAULTS: Record<string, string> = Object.fromEntries(TEXTS.map(x => [x.key, x.default]))
export const textDefault = (key: string): string => DEFAULTS[key] ?? ''
export const isTextKey = (key: string): key is TextKey => Object.prototype.hasOwnProperty.call(DEFAULTS, key)

/** "{count} room types" + { count: 3 } → "3 room types". A placeholder with no value is left as typed. */
export function fill(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m))
}

/** Same as fill(), for values that are not plain text (a link…): returns the pieces in order */
export function fillParts<T>(text: string, vars: Record<string, T>): (string | T)[] {
  return text.split(/(\{\w+\})/).filter(Boolean).map(part => {
    const k = /^\{(\w+)\}$/.exec(part)?.[1]
    return k && Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : part
  })
}

/** The admin's wording when there is one, otherwise the built-in text */
export function pickText(saved: unknown, key: TextKey): string {
  const v = saved && typeof saved === 'object' ? (saved as Record<string, unknown>)[key] : undefined
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, TEXT_MAX) : DEFAULTS[key]
}

/** For server components and page metadata (client components use the useText() hook) */
export function textOf(content: { site?: { texts?: unknown } | null } | null | undefined, key: TextKey, vars?: Record<string, string | number>): string {
  return fill(pickText(content?.site?.texts, key), vars)
}

/** A saved map made safe: known keys only, text only, trimmed, never longer than TEXT_MAX */
export function cleanTexts(v: unknown): TextMap {
  const out: TextMap = {}
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (!isTextKey(k) || typeof val !== 'string') continue
    out[k] = val.trim().slice(0, TEXT_MAX)
  }
  return out
}
