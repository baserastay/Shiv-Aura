// Admin → "Website Texts" (the fixed words of the public site) and the guests / rooms limits of the booking forms, in a real browser.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { BASE, newPage, uiLogin, adminApi, closeBrowser, publicContent, uniq, MOBILE } from './helpers.mjs'

after(closeBrowser)

const HOTEL = '1' // "E2E City Hotel" with the rooms "E2E Deluxe Room" and "E2E Suite" (see run.mjs)
const tab = (page, name) => page.locator('nav.adm-tabs button', { hasText: name }).first()
const saveBtn = page => page.locator('button.hb-save')
const field = (page, key) => page.locator(`[data-texts-editor] [data-text-key="${key}"]`).locator('input, textarea')
const save = async page => { await saveBtn(page).click(); await page.getByText('Saved ✓').waitFor() }
const options = (page, sel) => page.locator(`${sel} option`).allInnerTexts()
const restoreSite = async before => { await (await adminApi()).saveContent(c => { c.site = before }) }

test('website texts: wording changed in Admin → Website Texts shows on the public pages after Save, survives reload, and only the changes are stored', async () => {
  const before = (await (await adminApi()).content()).site
  const T = { home_rooms_title: uniq('Our Suites'), rooms_check_button: uniq('Book this room'), rest_menu_button: uniq('See the menu'), form_guests: uniq('How many guests'), nav_contact: uniq('Reach us'), loc_title: 'Where is {name}?' }
  const page = await newPage()
  await uiLogin(page)
  try {
    await tab(page, 'Website Texts').click()
    await page.locator('[data-texts-editor]').waitFor()
    // every field starts with the text the website shows today
    assert.equal(await field(page, 'home_rooms_title').inputValue(), 'Our Rooms')
    assert.equal(await field(page, 'rooms_check_button').inputValue(), 'Check Availability')
    assert.equal(await page.locator('[data-text-key]').count(), await page.locator('[data-text-key] :is(input, textarea)').count())
    assert.equal(await page.locator('[data-text-reset]').count(), 0, 'nothing to reset yet')
    for (const [k, v] of Object.entries(T)) await field(page, k).fill(v)
    assert.equal(await page.locator('[data-text-reset]').count(), Object.keys(T).length, 'a Reset button next to each changed text')
    // the search box narrows the list by label or by the words themselves
    await page.getByLabel('Search the texts').fill('fully booked')
    const found = await page.locator('[data-text-key]').evaluateAll(els => els.map(e => e.dataset.textKey))
    assert.ok(found.includes('search_full') && found.includes('rooms_unavailable') && !found.includes('home_rooms_title'), found.join(','))
    await page.getByLabel('Search the texts').fill(T.nav_contact)
    assert.deepEqual(await page.locator('[data-text-key]').evaluateAll(els => els.map(e => e.dataset.textKey)), ['nav_contact'], 'finds a text by its new wording')
    await page.getByLabel('Search the texts').fill('zzz-no-such-text')
    await page.locator('[data-texts-none]').waitFor()
    await page.getByLabel('Search the texts').fill('')
    assert.deepEqual((await publicContent()).site.texts, before.texts ?? {}, 'nothing is public before Save')
    await save(page)
    assert.deepEqual((await publicContent()).site.texts, T, 'only the changed texts are stored')

    const visitor = await newPage()
    await visitor.goto(BASE)
    assert.equal((await visitor.locator('#gallery h2').first().innerText()).trim(), T.home_rooms_title)
    assert.deepEqual(Array.from(new Set(await visitor.locator('article[data-room] button').allInnerTexts())), [T.rooms_check_button])
    assert.ok((await visitor.locator('nav a', { hasText: T.nav_contact }).count()) > 0, 'header link renamed')
    assert.match(await visitor.locator('footer:not(.review-footer)').innerText(), new RegExp(T.nav_contact))
    await visitor.goto(`${BASE}/Gallery`)
    assert.equal((await visitor.locator('label[for="gallery-guests"]').innerText()).trim(), T.form_guests)
    assert.equal((await visitor.locator('#restaurant .rs-btn').first().innerText()).trim(), T.rest_menu_button)
    assert.equal((await visitor.locator('.hero-content h1').innerText()).trim(), 'Our Rooms', 'an untouched text keeps its wording')
    assert.deepEqual(Array.from(new Set(await visitor.locator('article[data-room] button').allInnerTexts())), [T.rooms_check_button])
    await visitor.locator('nav a', { hasText: T.nav_contact }).first().waitFor()
    await visitor.goto(`${BASE}/property/${HOTEL}`)
    assert.equal((await visitor.locator('label[for="enquiry-numberOfGuests"]').innerText()).trim(), T.form_guests, 'shared label: also in the room enquiry form')
    await visitor.goto(`${BASE}/contact`)
    assert.equal((await visitor.locator('label[for="contact-numberOfGuests"]').innerText()).trim(), T.form_guests, 'shared label: also in the contact form')
    // a {placeholder} is filled in wherever the admin put it
    assert.equal((await visitor.locator('#loc-title').innerText()).trim(), `Where is ${before.name}?`)
    await visitor.reload()
    assert.equal((await visitor.locator('#loc-title').innerText()).trim(), `Where is ${before.name}?`, 'survives a reload')
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()
    // phone menu uses the same link name
    const phone = await newPage(MOBILE)
    await phone.goto(BASE)
    await phone.locator('.mobile-menu-button button').click()
    await phone.locator('.mm-link', { hasText: T.nav_contact }).waitFor()
    await phone.context().close()

    await page.reload() // persistence in the panel itself
    await tab(page, 'Website Texts').click()
    for (const [k, v] of Object.entries(T)) assert.equal(await field(page, k).inputValue(), v, k)
    assert.equal(await field(page, 'rooms_title').inputValue(), 'Our Rooms')
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await restoreSite(before)
  }
})

test('website texts: "Reset", an emptied field and "Reset all texts" bring the original wording back', async () => {
  const api = await adminApi()
  const before = (await api.content()).site
  await api.saveContent(c => { c.site = { ...c.site, texts: { home_rooms_title: 'Changed heading', rooms_check_button: 'Changed button', rest_menu_button: 'Changed menu', rest_kicker: 'Changed kicker' } } })
  const page = await newPage()
  await uiLogin(page)
  try {
    await tab(page, 'Website Texts').click()
    assert.equal(await field(page, 'home_rooms_title').inputValue(), 'Changed heading')
    // per-field Reset
    await page.locator('[data-text-key="home_rooms_title"] [data-text-reset]').click()
    assert.equal(await field(page, 'home_rooms_title').inputValue(), 'Our Rooms')
    assert.equal(await page.locator('[data-text-key="home_rooms_title"] [data-text-reset]').count(), 0)
    // an emptied field shows the original as a grey hint and is saved as "use the original"
    await field(page, 'rooms_check_button').fill('')
    assert.equal(await field(page, 'rooms_check_button').getAttribute('placeholder'), 'Check Availability')
    // typing the original wording again is not stored either
    await field(page, 'rest_kicker').fill('Dining')
    await save(page)
    assert.deepEqual((await publicContent()).site.texts, { rest_menu_button: 'Changed menu' })
    let visitor = await newPage()
    await visitor.goto(BASE)
    assert.equal((await visitor.locator('#gallery h2').first().innerText()).trim(), 'Our Rooms')
    assert.deepEqual(Array.from(new Set(await visitor.locator('article[data-room] button').allInnerTexts())), ['Check Availability'])
    await visitor.goto(`${BASE}/Gallery`)
    assert.equal((await visitor.locator('#restaurant .rs-btn').first().innerText()).trim(), 'Changed menu')
    await visitor.context().close()

    // Reset all: asks first; "Cancel" keeps everything
    page.once('dialog', d => d.dismiss())
    await page.getByRole('button', { name: 'Reset all texts' }).click()
    assert.equal(await field(page, 'rest_menu_button').inputValue(), 'Changed menu')
    page.once('dialog', d => d.accept())
    await page.getByRole('button', { name: 'Reset all texts' }).click()
    assert.equal(await field(page, 'rest_menu_button').inputValue(), 'View Full Menu')
    assert.equal(await page.locator('[data-text-reset]').count(), 0)
    await save(page)
    assert.deepEqual((await publicContent()).site.texts, {})
    visitor = await newPage()
    await visitor.goto(`${BASE}/Gallery`)
    assert.equal((await visitor.locator('#restaurant .rs-btn').first().innerText()).trim(), 'View Full Menu')
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await restoreSite(before)
  }
})

test('guests / rooms limits set in Admin → Site & Brand change the choices of the Rooms search, the room enquiry form and the contact form', async () => {
  const before = (await (await adminApi()).content()).site
  const upTo = n => Array.from({ length: n }, (_, i) => (i ? `${i + 1}` : '1'))
  const guests = n => ['Select guests', ...upTo(n).map(v => (v === '1' ? '1 Guest' : `${v} Guests`))]
  const rooms = n => ['Select rooms', ...upTo(n).map(v => (v === '1' ? '1 Room' : `${v} Rooms`))]
  const visitor = await newPage()
  const page = await newPage()
  await uiLogin(page)
  try {
    // today: 1–10 in every form
    await visitor.goto(`${BASE}/Gallery`)
    assert.deepEqual(await options(visitor, '#gallery-guests'), guests(10)); assert.deepEqual(await options(visitor, '#gallery-rooms'), rooms(10))

    await tab(page, 'Site & Brand').click()
    const g = page.getByLabel('Largest number of guests a visitor can choose'), r = page.getByLabel('Largest number of rooms a visitor can choose')
    assert.equal(await g.inputValue(), '10'); assert.equal(await r.inputValue(), '10')
    // a number outside 1–50 is not taken: the field goes back to the last good value
    await g.fill('500'); await g.blur()
    assert.equal(await g.inputValue(), '10')
    await g.fill('12'); await r.fill('3')
    await save(page)
    const site = (await publicContent()).site
    assert.equal(site.maxGuests, 12); assert.equal(site.maxRooms, 3)

    await visitor.goto(`${BASE}/Gallery`)
    assert.deepEqual(await options(visitor, '#gallery-guests'), guests(12)); assert.deepEqual(await options(visitor, '#gallery-rooms'), rooms(3))
    await visitor.goto(`${BASE}/contact`)
    assert.deepEqual(await options(visitor, '#contact-numberOfGuests'), guests(12)); assert.deepEqual(await options(visitor, '#contact-numberOfRooms'), rooms(3))
    // the choices carried over from the search are accepted up to the new limits, and ignored beyond them
    await visitor.goto(`${BASE}/property/${HOTEL}?room=r1&guests=12&rooms=3`)
    assert.deepEqual(await options(visitor, '#enquiry-numberOfGuests'), guests(12)); assert.deepEqual(await options(visitor, '#enquiry-numberOfRooms'), rooms(3))
    await visitor.waitForFunction(() => document.querySelector('#enquiry-numberOfGuests')?.value === '12')
    assert.equal(await visitor.locator('#enquiry-numberOfRooms').inputValue(), '3')
    await visitor.goto(`${BASE}/property/${HOTEL}?room=r1&guests=13&rooms=4`)
    await visitor.waitForLoadState('networkidle')
    assert.equal(await visitor.locator('#enquiry-numberOfGuests').inputValue(), ''); assert.equal(await visitor.locator('#enquiry-numberOfRooms').inputValue(), '')
    assert.deepEqual(visitor.errors, [])

    await page.reload()
    await tab(page, 'Site & Brand').click()
    assert.equal(await page.getByLabel('Largest number of guests a visitor can choose').inputValue(), '12')
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close(); await visitor.context().close()
    await restoreSite(before)
  }
})

test('contact page top bar: "I\'m interested in" lists the room types (then General inquiry, Other); choosing one sets the Room Type of the form', async () => {
  const api = await adminApi()
  const backup = await api.content()
  const visitor = await newPage()
  try {
    await visitor.goto(`${BASE}/contact`)
    assert.deepEqual(await options(visitor, '#hero-inquiry'), ['Select...', 'E2E Deluxe Room', 'E2E Suite', 'General inquiry', 'Other'], 'the visible rooms of the hotel, never the hidden one')
    // a hotel with the three standard room types: "Standard" is offered as "Standard Room", and so on
    await api.saveContent(c => { c.properties.find(p => p.id === HOTEL).rooms = [] })
    await visitor.goto(`${BASE}/contact`)
    assert.deepEqual(await options(visitor, '#hero-inquiry'), ['Select...', 'Standard Room', 'Deluxe Room', 'Super Deluxe Room', 'General inquiry', 'Other'])
    await visitor.waitForLoadState('networkidle')
    await visitor.locator('#hero-name').fill('Top Bar Guest')
    await visitor.locator('#hero-inquiry').selectOption({ label: 'Deluxe Room' })
    await visitor.locator('form.contact-hero-form button[type="submit"]').click()
    await visitor.waitForFunction(() => document.querySelector('#contact-roomType')?.value === 'Deluxe')
    assert.equal(await visitor.locator('#contact-roomType option:checked').innerText().then(t => t.trim().split(' — ')[0]), 'Deluxe')
    assert.equal(await visitor.locator('#contact-name').inputValue(), 'Top Bar Guest')
    assert.match(await visitor.locator('#contact-message').inputValue(), /^Interested in: Deluxe Room/)
    // "General inquiry" leaves the room type alone and only notes the interest
    await visitor.locator('#hero-inquiry').selectOption({ label: 'General inquiry' })
    await visitor.locator('form.contact-hero-form button[type="submit"]').click()
    await visitor.waitForFunction(() => document.querySelector('#contact-message')?.value.startsWith('Interested in: General inquiry'))
    assert.equal(await visitor.locator('#contact-roomType').inputValue(), 'Deluxe')
    assert.deepEqual(visitor.errors, [])
  } finally {
    await visitor.context().close()
    await (await adminApi()).saveContent(c => { c.properties = backup.properties; c.trash = backup.trash })
  }
})
