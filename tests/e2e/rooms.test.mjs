// Hotel website: the one hotel's room categories (many or one), the room cards, the room page and the brand settings, in a real browser.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { BASE, newPage, uiLogin, adminApi, closeBrowser, publicContent, uniq, isoDay, MOBILE } from './helpers.mjs'

after(closeBrowser)

const HOTEL = '1' // "E2E City Hotel", the first listing = the hotel: Deluxe Room, Suite and one hidden category (see run.mjs)
const HOTEL_TAB = 'Hotel, Rooms & Availability'
const tab = (page, name) => page.locator('nav.adm-tabs button', { hasText: name }).first()
const saveBtn = page => page.locator('button.hb-save')
const fillEnquiry = async (page, name) => {
  await page.waitForLoadState('networkidle')
  await page.locator('#enquiry-fullName').fill(name)
  await page.locator('#enquiry-phoneNumber').fill('+91 98765 43210')
  await page.locator('#enquiry-email').fill('guest@example.test')
  await page.locator('#enquiry-checkInDate').fill(isoDay(30))
  await page.locator('#enquiry-checkOutDate').fill(isoDay(32))
}
const cards = page => page.locator('article[data-room]')
const cardNames = page => cards(page).locator('h2').allInnerTexts()
const roomOptions = page => page.locator('#enquiry-roomType option').allInnerTexts() // only the rooms: there is no "Any room type"
const FEATURES = ['1 Private Bathroom', '1 Private Balcony'] // what a new room category starts with (lib/rooms.ts)
const AMENITIES = ['Air Conditioning', 'Free Wi-Fi', 'Television', 'Attached Bathroom', 'Hot Water', 'Daily Housekeeping']
/** what the room page says about the room it is showing */
const roomPage = async page => ({
  h1: (await page.locator('h1').first().innerText()).trim(),
  facts: (await page.locator('[data-room-fact]').allInnerTexts()).map(t => t.trim()),
  price: (await page.locator('[data-room-price]').allInnerTexts()).map(t => t.trim()),
  selected: (await page.locator('[data-selected-room]').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()),
})
const onEnquiry = (page, hotel, room) => page.waitForURL(u => u.pathname === `/property/${hotel}` && u.searchParams.get('room') === room && u.hash === '#enquiry')
const submit = page => page.locator('form:has(#enquiry-fullName) button[type="submit"]').first()

test('multiple categories: the hotel page is about ONE room (the first until another is picked in the enquiry form): its name, facts, price, description and amenities; the enquiry carries the room and the brand', async () => {
  const name = uniq('RoomGuest')
  const page = await newPage()
  await page.goto(`${BASE}/property/${HOTEL}`)
  await page.locator('#enquiry-fullName').waitFor()
  await page.waitForLoadState('networkidle')
  // opened without a choice: the first visible room
  assert.deepEqual(await roomPage(page), { h1: 'E2E Deluxe Room', facts: ['2 Adults', '1 King Bed', '300 sq ft'], price: ['₹4,500 / night'], selected: ['🛏️ E2E Deluxe Room · ₹4,500 / night'] })
  await page.getByRole('heading', { name: 'About the Room' }).waitFor()
  let body = await page.evaluate(() => document.body.innerText)
  assert.match(body, /A bright room with a city view\./)
  assert.match(body, /Breakfast/, 'the room\'s own amenities'); assert.doesNotMatch(body, /Bonfire|Swimming Pool/, 'not the hotel\'s')
  // the old property header is gone: no location line, no property tags, no property price
  const head = await page.locator('h1').first().locator('xpath=..').innerText()
  assert.doesNotMatch(head, /Sohna Road|Room Types|Bedrooms|Bathrooms|Guests|₹10,000|Also on|Farmhouse|Hotel/)
  assert.doesNotMatch(body, /About This Property|E2E Hidden Room/)
  // no room section on the page; the tab title is still the hotel | brand
  assert.equal(await page.locator('#rooms, article[data-room]').count(), 0)
  assert.match(await page.title(), /E2E City Hotel \| E2E Stays/)

  // the picker offers exactly the visible rooms (no "Any room type") and shows the current one
  const select = page.locator('#enquiry-roomType')
  assert.deepEqual(await roomOptions(page), ['E2E Deluxe Room — ₹4,500 / night', 'E2E Suite — ₹9,000 / night'])
  assert.equal(await select.inputValue(), 'r1')
  // picking another room turns the whole page into that room
  await select.selectOption('r2')
  await page.locator('h1', { hasText: 'E2E Suite' }).first().waitFor()
  assert.deepEqual(await roomPage(page), { h1: 'E2E Suite', facts: ['3 Adults', '1 King Bed + Sofa Bed', '520 sq ft'], price: ['₹9,000 / night'], selected: ['🛏️ E2E Suite · ₹9,000 / night'] })
  body = await page.evaluate(() => document.body.innerText)
  assert.match(body, /Separate living area\./); assert.doesNotMatch(body, /A bright room with a city view\./)
  assert.match(body, /Bathtub/); assert.doesNotMatch(body, /Breakfast/)
  // the form names the brand as the property, not the listing
  // several rooms: no read-only "Selected Property" field; the picker is labelled "Selected Room"
  assert.equal(await page.locator('#enquiry-selectedProperty').count(), 0)
  assert.equal((await page.locator('label[for="enquiry-roomType"]').innerText()).trim(), 'Selected Room')
  await fillEnquiry(page, name)
  assert.equal(await select.inputValue(), 'r2')
  await submit(page).click()
  await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
  const rows = await (await adminApi()).enquiries(name)
  assert.equal(rows.length, 1); assert.equal(rows[0].roomType, 'E2E Suite'); assert.equal(rows[0].propertyId, HOTEL); assert.equal(rows[0].propertyTitle, 'E2E Stays')
  assert.deepEqual(page.errors, [])
  await page.context().close()

  // the admin inbox shows the category
  const admin = await newPage()
  await uiLogin(admin)
  await tab(admin, 'Enquiries').click()
  await admin.getByText(name).first().waitFor()
  await admin.getByText(/Room type:\s*E2E Suite/).first().waitFor()
  await admin.context().close()
})

test('room cards on the home page and the Rooms page (/Gallery): one card per visible room category; "Check Availability" opens the page of that room with it chosen in the enquiry form (desktop + phone)', async () => {
  for (const [start, device] of [['/', {}], ['/Gallery', MOBILE]]) {
    const name = uniq('RoomCardGuest')
    const page = await newPage(device)
    await page.goto(BASE)
    if (start === '/Gallery') { // through the menu link "Rooms & Stays"
      await page.getByRole('button', { name: 'Open menu' }).click()
      await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Rooms & Stays' }).click()
      await page.waitForURL(/\/Gallery$/)
    }
    await page.getByRole('heading', { name: 'Our Rooms' }).first().waitFor()
    const grid = page.locator(`[data-hotel="${HOTEL}"]`)
    await grid.waitFor()
    assert.equal(await page.locator('[data-hotel]').count(), 1, 'one hotel')
    if (start === '/') assert.equal(await page.locator('section#gallery [data-hotel]').count(), 1, 'the cards are in the home page "Our Rooms" section')
    // one card per visible category, in admin order: photo, price, name, button
    assert.deepEqual(await cards(page).evaluateAll(els => els.map(e => e.getAttribute('data-room'))), ['r1', 'r2'])
    assert.deepEqual(await cardNames(page), ['E2E Deluxe Room', 'E2E Suite'])
    assert.deepEqual(await cards(page).locator('.hr-price').allInnerTexts(), ['₹4,500 / night', '₹9,000 / night'])
    assert.equal(await cards(page).getByRole('button', { name: 'Check Availability' }).count(), 2)
    assert.deepEqual(await cards(page).locator('img').evaluateAll(els => els.map(e => e.getAttribute('alt'))), ['E2E Deluxe Room', 'E2E Suite'])
    // only the rooms: no hotel line, no details link, no bedrooms, no old listings, no hidden room, no old room section
    assert.equal(await page.locator('#rooms').count(), 0)
    assert.equal(await page.getByRole('link', { name: /Photos, amenities/ }).count(), 0)
    assert.doesNotMatch(await grid.innerText(), /E2E City Hotel|Sohna Road|bedroom|bathroom|Also on/i)
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /E2E Pool Farmhouse|E2E Garden Farmhouse|E2E Hidden Room/)
    assert.equal(await page.getByText('Not available for your dates').count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll')

    // pick the Suite → the hotel page, enquiry form, Suite already chosen
    await page.locator('article[data-room="r2"]').getByRole('button', { name: 'Check Availability' }).click()
    await onEnquiry(page, HOTEL, 'r2')
    await page.locator('[data-selected-room]', { hasText: 'E2E Suite' }).waitFor()
    assert.equal(await page.locator('#enquiry-roomType').inputValue(), 'r2')
    assert.equal((await roomPage(page)).h1, 'E2E Suite', 'the page is about the chosen room')
    await fillEnquiry(page, name)
    assert.equal(await page.locator('#enquiry-roomType').inputValue(), 'r2', 'still chosen once the page has settled')
    await submit(page).click()
    await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
    const rows = await (await adminApi()).enquiries(name)
    assert.equal(rows.length, 1); assert.equal(rows[0].roomType, 'E2E Suite'); assert.equal(rows[0].propertyId, HOTEL)
    assert.deepEqual(page.errors, [])
    await page.context().close()
  }
  const page = await newPage()
  // the whole card is clickable, not only the button
  await page.goto(`${BASE}/Gallery`)
  await page.locator('article[data-room="r1"] img').click()
  await onEnquiry(page, HOTEL, 'r1')
  await page.locator('[data-selected-room]', { hasText: 'E2E Deluxe Room' }).waitFor()
  // a room id that does not exist (or is hidden) in the link falls back to the first room
  for (const bad of ['nope', 'r3']) {
    await page.goto(`${BASE}/property/${HOTEL}?room=${bad}#enquiry`)
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('#enquiry-roomType').inputValue(), 'r1', `?room=${bad}`)
    const shown = await roomPage(page)
    assert.equal(shown.h1, 'E2E Deluxe Room', `?room=${bad}`); assert.match(shown.selected[0], /E2E Deluxe Room/)
    assert.equal(await page.getByText('E2E Hidden Room').count(), 0)
  }
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('single category: one room card, no picker in the enquiry form, and the enquiry still carries the room (desktop + phone)', async () => {
  const admin = await adminApi()
  const before = (await admin.content()).properties.find(p => p.id === HOTEL).rooms
  await admin.saveContent(c => { const p = c.properties.find(p => p.id === HOTEL); p.rooms = [p.rooms[0]] })
  try {
    for (const device of [{}, MOBILE]) {
      const name = uniq('SingleGuest')
      const page = await newPage(device)
      await page.goto(`${BASE}/Gallery`)
      await cards(page).first().waitFor()
      assert.deepEqual(await cardNames(page), ['E2E Deluxe Room'])
      await cards(page).getByRole('button', { name: 'Check Availability' }).click()
      await onEnquiry(page, HOTEL, 'r1')
      await page.locator('[data-selected-room]', { hasText: 'E2E Deluxe Room' }).waitFor()
      assert.equal(await page.locator('#enquiry-roomType').count(), 0, 'no picker for a single category')
      // the one room is shown read-only as the "Selected Room"
      assert.equal(await page.locator('#enquiry-selectedProperty').inputValue(), 'E2E Deluxe Room')
      assert.equal((await page.locator('label[for="enquiry-selectedProperty"]').innerText()).trim(), 'Selected Room')
      assert.equal(await page.locator('#rooms, article[data-room]').count(), 0, 'no room section on the hotel page')
      assert.match(await page.locator('h1').first().locator('xpath=..').innerText(), /E2E Deluxe Room/, 'the header names the one room type')
      // nothing sticks out sideways on a phone
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll')
      await fillEnquiry(page, name)
      await submit(page).click()
      await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
      const rows = await admin.enquiries(name)
      assert.equal(rows.length, 1); assert.equal(rows[0].roomType, 'E2E Deluxe Room')
      assert.deepEqual(page.errors, [])
      await page.context().close()
    }
    // opened directly (no ?room=) the one room is implied as well
    const page = await newPage()
    await page.goto(`${BASE}/property/${HOTEL}`)
    await page.locator('[data-selected-room]', { hasText: 'E2E Deluxe Room' }).waitFor()
    await page.context().close()
  } finally {
    await admin.saveContent(c => { c.properties.find(p => p.id === HOTEL).rooms = before })
  }
})

test('a hotel without room categories of its own is offered with the site room types (Standard, Deluxe, Super Deluxe, no prices); with no room types at all it is the plain property page with nothing to choose', async () => {
  const admin = await adminApi()
  const before = await admin.content()
  const hotelBefore = before.properties.find(p => p.id === HOTEL)
  await admin.saveContent(c => { const p = c.properties.find(p => p.id === HOTEL); p.rooms = []; p.bedrooms = 3; p.bathrooms = 2 })
  const page = await newPage()
  try {
    // 1) the site's room types stand in, on the website only (nothing is written to the hotel)
    const name = uniq('SiteTypeGuest')
    for (const path of ['/', '/Gallery']) {
      await page.goto(BASE + path)
      await cards(page).first().waitFor()
      assert.deepEqual(await cardNames(page), ['Standard', 'Deluxe', 'Super Deluxe'], path)
      assert.equal(await page.locator('.hr-price').count(), 0, `${path}: no price badge without a price`)
    }
    assert.deepEqual((await admin.content()).properties.find(p => p.id === HOTEL).rooms ?? [], [], 'not stored')
    await page.locator('article[data-room]', { hasText: 'Super Deluxe' }).getByRole('button', { name: 'Check Availability' }).click()
    await onEnquiry(page, HOTEL, 'r3')
    await page.locator('[data-selected-room]', { hasText: 'Super Deluxe' }).waitFor()
    assert.deepEqual(await roomOptions(page), ['Standard', 'Deluxe', 'Super Deluxe'])
    // the room page: "… Room" title, the starting highlights as tags, no price, a generated description, the starting amenities
    assert.deepEqual(await roomPage(page), { h1: 'Super Deluxe Room', facts: [...FEATURES, '2 Guests'], price: [], selected: ['🛏️ Super Deluxe'] })
    let body = await page.evaluate(() => document.body.innerText)
    assert.match(body, /Super Deluxe Room at E2E Stays for 2 Guests with 1 Private Bathroom and 1 Private Balcony\./)
    for (const a of AMENITIES) assert.ok(body.includes(a), `amenity "${a}"`)
    assert.doesNotMatch(body, /Bonfire/)
    assert.equal(await page.locator('#enquiry-roomType').inputValue(), 'r3')
    await fillEnquiry(page, name)
    await submit(page).click()
    await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
    let rows = await admin.enquiries(name)
    assert.equal(rows.length, 1); assert.equal(rows[0].roomType, 'Super Deluxe'); assert.equal(rows[0].propertyId, HOTEL); assert.equal(rows[0].propertyTitle, 'E2E Stays')

    // 2) no room types on the site either → no cards, no picker, no room in the enquiry
    const name2 = uniq('NoRoomsGuest')
    await admin.saveContent(c => { c.site.roomTypes = [] })
    await page.goto(`${BASE}/Gallery`)
    await page.locator('[data-no-hotel]', { hasText: /our rooms will be listed here soon/i }).waitFor()
    assert.equal(await cards(page).count(), 0)
    await page.goto(`${BASE}/property/${HOTEL}`)
    await page.locator('#enquiry-fullName').waitFor()
    assert.equal(await page.locator('#enquiry-roomType').count(), 0); assert.equal(await page.locator('[data-selected-room], [data-room-fact], [data-room-price]').count(), 0)
    // the plain property page: the hotel's own name, tags, description and amenities
    assert.equal((await roomPage(page)).h1, 'E2E City Hotel')
    const head = await page.locator('h1').first().locator('xpath=..').innerText()
    assert.match(head, /3 Bedrooms/); assert.match(head, /2 Bathrooms/); assert.doesNotMatch(head, /Room Types/)
    body = await page.evaluate(() => document.body.innerText)
    assert.match(body, /About This Property/); assert.match(body, /Bonfire/)
    assert.equal(await page.locator('#enquiry-selectedProperty').inputValue(), 'E2E City Hotel')
    await fillEnquiry(page, name2)
    await submit(page).click()
    await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
    rows = await admin.enquiries(name2)
    assert.equal(rows.length, 1); assert.equal(rows[0].roomType, undefined); assert.equal(rows[0].propertyTitle, 'E2E City Hotel')
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await admin.saveContent(c => { c.site = before.site; const p = c.properties.find(p => p.id === HOTEL); p.rooms = hotelBefore.rooms; p.bedrooms = hotelBefore.bedrooms; p.bathrooms = hotelBefore.bathrooms })
  }
})

test('contact page: the hotel is chosen for the guest (no property picker), only the room type is asked; the choice is stored', async () => {
  const name = uniq('ContactRoom')
  const page = await newPage()
  await page.goto(`${BASE}/contact`)
  await page.waitForLoadState('networkidle')
  // the property picker is there for the form but not shown, with the hotel already selected
  const prop = page.locator('#contact-property')
  assert.equal(await prop.isVisible(), false, 'no property picker with one hotel')
  assert.equal(await prop.inputValue(), HOTEL)
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /E2E Pool Farmhouse|E2E Garden Farmhouse/)
  // so the room types are offered straight away
  const picker = page.locator('#contact-roomType')
  await picker.waitFor()
  assert.equal(await picker.isVisible(), true)
  assert.deepEqual((await picker.locator('option').allInnerTexts()).slice(1), ['E2E Deluxe Room — ₹4,500 / night', 'E2E Suite — ₹9,000 / night'])
  await picker.selectOption('E2E Deluxe Room')
  await page.locator('#contact-name').fill(name)
  await page.locator('#contact-phone').fill('9876543210')
  await page.locator('#contact-email').fill('guest@example.test')
  await page.locator('#contact-checkInDate').fill(isoDay(40))
  await page.locator('#contact-checkOutDate').fill(isoDay(41))
  await page.locator('#contact-form button[type="submit"]').first().click()
  await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
  const rows = await (await adminApi()).enquiries(name)
  assert.equal(rows.length, 1); assert.equal(rows[0].roomType, 'E2E Deluxe Room'); assert.equal(rows[0].source, 'contact')
  assert.equal(rows[0].propertyId, HOTEL, 'the enquiry is for the hotel')
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('admin: add, edit, hide and remove a room category in the hotel editor; the website follows after Save', async () => {
  const api = await adminApi()
  const before = (await api.content()).properties.find(p => p.id === HOTEL).rooms
  const page = await newPage()
  page.on('dialog', d => d.accept())
  await uiLogin(page)
  try {
    await tab(page, HOTEL_TAB).click()
    await page.locator('[data-hotel-card]').getByRole('button', { name: 'Edit hotel & rooms' }).click()
    const ed = page.locator('[data-rooms-editor]')
    await ed.waitFor()
    await ed.getByText('2 room types are shown on the website.').waitFor()
    // quick add + fill in
    await ed.getByRole('button', { name: '+ Super Deluxe', exact: true }).click()
    await ed.getByLabel('Price per night').fill('₹6,200')
    await ed.getByLabel('Guests', { exact: true }).fill('4 Guests')
    await ed.getByText('3 room types are shown on the website.').waitFor()
    // a new room starts with highlights and amenities; both are editable lists
    const HL = 'Room highlights (shown as tags, for example 1 Private Bathroom)'
    assert.deepEqual(await ed.getByRole('group', { name: HL }).locator('input').evaluateAll(els => els.map(e => e.value)), FEATURES)
    assert.deepEqual(await ed.getByRole('group', { name: 'Room amenities' }).locator('input').evaluateAll(els => els.map(e => e.value)), AMENITIES)
    await ed.getByLabel(`${HL} 1`, { exact: true }).fill('1 Private Terrace')
    await ed.getByRole('group', { name: HL }).getByRole('button', { name: '+ Add' }).click()
    await ed.getByLabel(`${HL} 3`, { exact: true }).fill('City View')
    await ed.getByRole('button', { name: 'Remove Room amenities 3', exact: true }).click() // no Television
    // hide the Suite, un-hide the hidden one
    await ed.locator('[data-room="r2"]').getByRole('button', { name: 'Hide' }).click()
    await ed.locator('[data-room="r3"]').getByRole('button', { name: 'Show' }).click()
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    let rooms = (await publicContent()).properties.find(p => p.id === HOTEL).rooms
    assert.deepEqual(rooms.map(r => [r.name, r.hidden]), [['E2E Deluxe Room', false], ['E2E Suite', true], ['E2E Hidden Room', false], ['Super Deluxe', false]])
    assert.equal(rooms[3].price, '₹6,200'); assert.equal(rooms[3].guests, '4 Guests'); assert.equal(new Set(rooms.map(r => r.id)).size, 4, 'ids are unique')
    assert.deepEqual(rooms[3].features, ['1 Private Terrace', '1 Private Balcony', 'City View'])
    assert.deepEqual(rooms[3].amenities, AMENITIES.filter(a => a !== 'Television'))

    const visitor = await newPage()
    for (const path of ['/', '/Gallery']) { // the room cards on the home page and the Rooms page
      await visitor.goto(BASE + path)
      await visitor.locator('article[data-room] h2', { hasText: 'Super Deluxe' }).waitFor()
      assert.deepEqual(await cardNames(visitor), ['E2E Deluxe Room', 'E2E Hidden Room', 'Super Deluxe'], path)
    }
    // the new room's own page: highlights first, then guests; its price; its amenities
    await visitor.locator('article[data-room]', { hasText: 'Super Deluxe' }).getByRole('button', { name: 'Check Availability' }).click()
    await onEnquiry(visitor, HOTEL, rooms[3].id)
    await visitor.locator('h1', { hasText: 'Super Deluxe Room' }).first().waitFor()
    assert.deepEqual(await roomPage(visitor), { h1: 'Super Deluxe Room', facts: ['1 Private Terrace', '1 Private Balcony', 'City View', '4 Guests'], price: ['₹6,200 / night'], selected: ['🛏️ Super Deluxe · ₹6,200 / night'] })
    const body = await visitor.evaluate(() => document.body.innerText)
    assert.match(body, /Super Deluxe Room at E2E Stays for 4 Guests with 1 Private Terrace and 1 Private Balcony and City View\./)
    assert.match(body, /Daily Housekeeping/); assert.doesNotMatch(body, /Television/)
    // and the picker in the enquiry form
    assert.deepEqual(await roomOptions(visitor), ['E2E Deluxe Room — ₹4,500 / night', 'E2E Hidden Room — ₹1,000 / night', 'Super Deluxe — ₹6,200 / night'])
    await visitor.context().close()

    // remove down to one → the editor says "single category"; survives a reload of the panel
    for (const id of ['r2', 'r3']) await ed.locator(`[data-room="${id}"]`).getByRole('button', { name: /^Remove / }).click()
    await ed.getByRole('button', { name: 'Remove Super Deluxe', exact: true }).click()
    await ed.getByText('Single type: 1 room type is shown on the website.').waitFor()
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    rooms = (await publicContent()).properties.find(p => p.id === HOTEL).rooms
    assert.deepEqual(rooms.map(r => r.name), ['E2E Deluxe Room'])
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await (await adminApi()).saveContent(c => { c.properties.find(p => p.id === HOTEL).rooms = before })
  }
})

test('admin: with no hotel on the website "+ Set Up the Hotel" starts it with the room types Standard, Deluxe, Super Deluxe; each can be priced, renamed or removed', async () => {
  const title = uniq('E2E Wizard Hotel')
  const api = await adminApi()
  // no visible listing = no hotel (the three seeded listings are hidden for this test)
  await api.saveContent(c => { for (const p of c.properties) p.hidden = true })
  const page = await newPage()
  await uiLogin(page)
  let id
  try {
    await tab(page, HOTEL_TAB).click()
    await page.getByText('No hotel is shown on the website yet.').waitFor()
    await page.getByText(/No hotel is on the website yet\. Click “\+ Set Up the Hotel”, or unhide one of the old listings below/).waitFor()
    assert.equal(await page.locator('[data-hotel-card], [data-make-hotel], [data-room-types-bar]').count(), 0)
    assert.match(await page.locator('[data-old-listings] summary').innerText(), /Old listings \(3\)/)
    await page.getByRole('button', { name: '+ Set Up the Hotel' }).click()
    const wz = page.getByRole('dialog', { name: 'Add new property' })
    assert.equal(await wz.getByText(/Property type/i).count(), 0, 'no Farmhouse / Hotel choice any more')
    await wz.getByPlaceholder(/Grand Residency, Sector 29 Gurgaon/).fill(title)
    await wz.getByPlaceholder('e.g. Sector 29, Gurgaon').fill('MG Road, Gurgaon')
    await wz.getByPlaceholder('10000').fill('3500')
    await wz.getByPlaceholder('Max').fill('3')
    await wz.getByRole('button', { name: 'Next →' }).click()
    // Rooms step: the three room types are already there
    for (const [i, name] of ['Standard', 'Deluxe', 'Super Deluxe'].entries()) assert.equal(await wz.getByLabel(`Room type ${i + 1} name`).inputValue(), name)
    // an unnamed row is refused
    await wz.getByLabel('Room type 1 name').fill('')
    await wz.getByRole('button', { name: 'Next →' }).click()
    await wz.getByText(/Give every room type a name/).waitFor()
    await wz.getByLabel('Room type 1 name').fill('Standard AC') // renamed
    await wz.getByLabel('Room type 1 price per night').fill('3500')
    await wz.getByLabel('Room type 2 price per night').fill('5000')
    await wz.getByRole('button', { name: 'Remove room type 3' }).click() // this hotel has no Super Deluxe
    await wz.getByRole('button', { name: 'Next →' }).click()
    // Photos
    await wz.locator('input[type="file"]').setInputFiles('public/icon-192.png')
    await wz.locator('.wz-ph').first().waitFor()
    await wz.getByRole('button', { name: 'Next →' }).click()
    await wz.locator('textarea').first().fill('A friendly city stay close to the metro, with clean rooms and breakfast.')
    await wz.getByRole('button', { name: 'Next →' }).click()
    await wz.getByRole('button', { name: 'Next →' }).click()
    await wz.getByText(/Room types:\s*Standard AC, Deluxe/).waitFor()
    await wz.getByRole('button', { name: 'Create & publish' }).click()
    await page.getByText('Saved ✓').waitFor()
    const pub = (await publicContent()).properties
    assert.deepEqual(pub.map(p => p.title), [title], 'the new hotel is the only public listing')
    id = pub[0].id
    assert.deepEqual(pub[0].rooms.map(r => [r.name, r.price]), [['Standard AC', '₹3,500'], ['Deluxe', '₹5,000']])
    // it is the hotel on the website: its page and the room cards
    const visitor = await newPage()
    for (const r of pub[0].rooms) { assert.deepEqual(r.features, FEATURES, `${r.name}: starting highlights`); assert.deepEqual(r.amenities, AMENITIES, `${r.name}: starting amenities`) }
    await visitor.goto(`${BASE}/property/${id}`)
    await visitor.locator('h1', { hasText: 'Standard AC Room' }).first().waitFor() // the page of its first room
    assert.match(await visitor.title(), new RegExp(title))
    assert.deepEqual((await roomPage(visitor)).price, ['₹3,500 / night'])
    assert.deepEqual(await roomOptions(visitor), ['Standard AC — ₹3,500 / night', 'Deluxe — ₹5,000 / night'])
    await visitor.goto(`${BASE}/Gallery`)
    await visitor.locator(`[data-hotel="${id}"]`).waitFor()
    assert.deepEqual(await cardNames(visitor), ['Standard AC', 'Deluxe'])
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()
    // and in the admin: it is the hotel card, and it cannot be set up twice
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    assert.deepEqual(await page.locator('[data-hotel-card] h3.pc-title').allInnerTexts(), [title])
    assert.equal(await page.getByRole('button', { name: '+ Set Up the Hotel' }).count(), 0)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    // remove it for good and show the seeded listings again, so the other tests see the seeded state
    const api = await adminApi()
    await api.saveContent(c => { c.properties = c.properties.filter(p => p.title !== title); for (const p of c.properties) p.hidden = false })
    await api.saveContent(c => { c.trash = c.trash.filter(p => p.title !== title) })
  }
})

test('admin: the room types list is editable, and one click adds the missing room types to the hotel (and only the hotel)', async () => {
  const api = await adminApi()
  const before = await api.content()
  const page = await newPage()
  page.on('dialog', d => d.accept())
  await uiLogin(page)
  try {
    // add a fourth type to the site-wide list
    await tab(page, 'Site & Brand').click()
    const box = page.locator('[data-room-types]')
    assert.deepEqual(await box.locator('input').evaluateAll(els => els.map(e => e.value)), ['Standard', 'Deluxe', 'Super Deluxe'])
    await box.getByRole('button', { name: '+ Add' }).click()
    await box.getByLabel('Room type 4', { exact: true }).fill('Family Suite')
    // one click on the Hotel tab gives the hotel the four types
    await tab(page, HOTEL_TAB).click()
    const bar = page.locator('[data-room-types-bar]')
    await bar.getByText('Room categories: Standard · Deluxe · Super Deluxe · Family Suite').waitFor()
    await bar.getByText('The hotel is missing 4 of them.').waitFor()
    assert.equal(await bar.getByRole('button', { name: /every property/ }).count(), 0)
    await bar.getByRole('button', { name: '+ Add them to the hotel' }).click()
    await bar.getByText('The hotel has all of them.').waitFor()
    assert.equal(await bar.getByRole('button', { name: '+ Add them to the hotel' }).count(), 0, 'nothing left to add')
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    const c = await publicContent()
    assert.deepEqual(c.site.roomTypes, ['Standard', 'Deluxe', 'Super Deluxe', 'Family Suite'])
    // rooms the hotel already had are kept, in front
    const hotelRooms = c.properties.find(p => p.id === HOTEL).rooms
    assert.deepEqual(hotelRooms.map(r => r.name), ['E2E Deluxe Room', 'E2E Suite', 'E2E Hidden Room', 'Standard', 'Deluxe', 'Super Deluxe', 'Family Suite'])
    assert.equal(new Set(hotelRooms.map(r => r.id)).size, hotelRooms.length, 'room ids are unique')
    // the old listings are left alone
    for (const id of ['2', '3']) assert.deepEqual(c.properties.find(p => p.id === id).rooms ?? [], [], `listing ${id} got no rooms`)
    // the Rooms page now offers them
    const visitor = await newPage()
    await visitor.goto(`${BASE}/Gallery`)
    await visitor.locator('article[data-room]').first().waitFor()
    assert.deepEqual(await cardNames(visitor), ['E2E Deluxe Room', 'E2E Suite', 'Standard', 'Deluxe', 'Super Deluxe', 'Family Suite'])
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()
    // inside the hotel each type is fully editable
    await page.locator('[data-hotel-card]').getByRole('button', { name: 'Edit hotel & rooms' }).click()
    const ed = page.locator('[data-rooms-editor]')
    await ed.locator('[data-room]', { hasText: 'Super Deluxe' }).getByRole('button', { name: 'Edit' }).click()
    await ed.getByLabel('Room type name').fill('Super Deluxe Pool View')
    await ed.getByLabel('Price per night').fill('₹7,500')
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    const r = (await publicContent()).properties.find(p => p.id === HOTEL).rooms[5]
    assert.equal(r.name, 'Super Deluxe Pool View'); assert.equal(r.price, '₹7,500')
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await (await adminApi()).saveContent(c => { c.site = before.site; for (const p of c.properties) p.rooms = before.properties.find(x => x.id === p.id)?.rooms ?? [] })
  }
})

test('brand: the name, tagline and logo set in Admin → Site & Brand show in the header, footer, tab title and admin panel', async () => {
  const api = await adminApi()
  const before = (await api.content()).site
  const brand = uniq('Hotel Brand')
  const page = await newPage()
  await uiLogin(page)
  try {
    await tab(page, 'Site & Brand').click()
    await page.getByLabel('Brand name').fill(brand)
    await page.getByLabel(/^Tagline/).fill('Sleep well, pay less')
    // a bad Instagram link is explained and blocks the save
    await page.getByLabel(/^Instagram link/).fill('instagram.com/x')
    await saveBtn(page).click()
    await page.getByText(/Instagram link must start with https/i).first().waitFor()
    assert.equal((await publicContent()).site.name, before.name, 'nothing saved')
    await page.getByLabel(/^Instagram link/).fill('https://www.instagram.com/e2ehotel/')
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    await page.locator('.adm-brand', { hasText: brand }).waitFor()

    const visitor = await newPage()
    await visitor.goto(BASE)
    assert.match(await visitor.title(), new RegExp(brand))
    assert.equal(await visitor.locator('.nav-logo img').first().getAttribute('alt'), `${brand} logo`)
    const footer = await visitor.locator('footer:not(.review-footer)').innerText()
    assert.match(footer, new RegExp(brand)); assert.match(footer, /Sleep well, pay less/); assert.match(footer, new RegExp(`© ${new Date().getFullYear()} ${brand}`))
    assert.equal(await visitor.locator('footer:not(.review-footer) a', { hasText: 'Instagram' }).getAttribute('href'), 'https://www.instagram.com/e2ehotel/')
    await visitor.goto(`${BASE}/property/${HOTEL}`)
    assert.match(await visitor.title(), new RegExp(`E2E City Hotel \\| ${brand}`))
    await visitor.goto(`${BASE}/Gallery`)
    assert.match(await visitor.title(), new RegExp(brand))
    await visitor.getByText('Sleep well, pay less').first().waitFor()
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()
  } finally {
    await page.context().close()
    await (await adminApi()).saveContent(c => { c.site = before })
  }
})
