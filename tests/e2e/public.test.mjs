// Public website: pages, responsiveness, failure handling and the enquiry forms — in a real browser.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { BASE, newPage, uiLogin, adminApi, closeBrowser, publicContent, uniq, isoDay, MOBILE } from './helpers.mjs'

after(closeBrowser)

const PAGES = ['/', '/Gallery', '/contact', '/amenities', '/farmhouse-for-party-in-gurgaon', '/property/1'] // property 1 = the hotel (see run.mjs)

test('every public page loads without script errors or broken images, and never scrolls sideways (phone, tablet, laptop)', async () => {
  for (const viewport of [{ width: 360, height: 740 }, { width: 768, height: 1024 }, { width: 1366, height: 768 }]) {
    const page = await newPage({ viewport, ...(viewport.width < 500 ? { isMobile: true, hasTouch: true } : {}) })
    for (const p of PAGES) {
      const res = await page.goto(BASE + p, { waitUntil: 'load' })
      assert.equal(res.status(), 200, p)
      await page.waitForTimeout(400)
      const m = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        broken: [...document.images].filter(i => i.complete && i.currentSrc && i.naturalWidth === 0).map(i => i.currentSrc),
        noSrc: [...document.images].filter(i => !i.getAttribute('src')).length,
        text: document.body.innerText.trim().length,
      }))
      assert.ok(m.overflow <= 1, `${p} @${viewport.width}: no horizontal scroll (${m.overflow}px)`)
      assert.deepEqual(m.broken, [], `${p} @${viewport.width}: broken images`)
      assert.equal(m.noSrc, 0, `${p} @${viewport.width}: <img> without src`)
      assert.ok(m.text > 200, `${p} @${viewport.width}: page has content`)
    }
    assert.deepEqual(page.errors, [], `script errors @${viewport.width}`)
    await page.context().close()
  }
})

test('unknown pages and unknown / malformed property ids are real 404s with a way back; the hotel page has its own title', async () => {
  for (const p of ['/nope', '/property/999999', '/property/%3Cscript%3E']) assert.equal((await fetch(BASE + p)).status, 404, p)
  assert.ok([400, 404].includes((await fetch(`${BASE}/property/%E0%A4%A`)).status), 'malformed URL is refused, not a crash')
  const page = await newPage()
  await page.goto(`${BASE}/property/999999`)
  await page.getByRole('link', { name: /see all rooms/i }).click() // the site's 404 page
  await page.waitForURL(/\/Gallery$/)
  await page.goto(`${BASE}/property/1`)
  assert.match(await page.title(), /E2E City Hotel/)
  // "Back to Rooms" must stay on the site even when the page was opened directly
  await page.getByRole('link', { name: /back to rooms/i }).first().click()
  await page.waitForURL(/\/Gallery$/)
  await page.context().close()
})

test('one hotel only: the other listings are not on any public page and their pages are 404s, although they are not hidden', async () => {
  // they exist and are not hidden (the admin keeps them as "old listings")…
  const all = (await publicContent()).properties
  assert.deepEqual(all.map(p => [p.id, !!p.hidden]), [['1', false], ['2', false], ['3', false]])
  // …but only the first one, the hotel, is reachable
  assert.equal((await fetch(`${BASE}/property/1`)).status, 200)
  for (const id of ['2', '3']) assert.equal((await fetch(`${BASE}/property/${id}`)).status, 404, `/property/${id}`)
  const page = await newPage()
  for (const p of ['/', '/Gallery', '/contact', '/amenities', '/property/1']) {
    await page.goto(BASE + p, { waitUntil: 'load' })
    await page.waitForTimeout(400)
    const html = await page.content()
    for (const other of ['E2E Pool Farmhouse Gurgaon', 'E2E Garden Farmhouse Noida']) assert.equal(html.includes(other), false, `${p} mentions "${other}"`)
    assert.equal(/\/property\/[23]\b/.test(html), false, `${p} links to another listing`)
    assert.deepEqual(page.errors, [], `script errors on ${p}`)
  }
  // opened in the browser it is the not-found page, with a way back
  await page.goto(`${BASE}/property/2`)
  await page.getByRole('link', { name: /see all rooms/i }).waitFor()
  assert.equal(await page.locator('#enquiry-fullName').count(), 0, 'no enquiry form for a listing that is not the hotel')
  await page.context().close()
})

test('Rooms page date search: answers for the hotel only: "fully booked" on its booked nights, "available" otherwise', async () => {
  const admin = await adminApi()
  // the hotel is booked on these nights; the old listings are free (they must not make the answer "available")
  await admin.saveContent(c => { c.properties.find(p => p.id === '1').bookedDates = [isoDay(50), isoDay(51)] })
  const page = await newPage()
  try {
    await page.goto(`${BASE}/Gallery`)
    await page.waitForLoadState('networkidle')
    await page.getByRole('heading', { name: 'Our Rooms' }).first().waitFor()
    const search = async (a, b) => {
      await page.locator('#gallery-check-in').fill(isoDay(a)); await page.locator('#gallery-check-out').fill(isoDay(b))
      await page.locator('form:has(#gallery-check-in) button[type="submit"]').click()
    }
    const cards = page.locator('article[data-room]')
    await cards.first().waitFor()
    assert.equal(await page.getByText('Not available for your dates').count(), 0, 'no answer before a search')
    await search(50, 52)
    await page.getByText(/We are fully booked for these dates.*try other dates/).waitFor()
    assert.equal(await page.getByText(/Rooms are available for these dates/).count(), 0)
    // the room cards stay listed, each marked as not available
    assert.deepEqual(await cards.locator('h2').allInnerTexts(), ['E2E Deluxe Room', 'E2E Suite'])
    assert.equal(await cards.getByText('Not available for your dates').count(), 2)
    await search(60, 62)
    await page.getByText(/Rooms are available for these dates.*choose your room below/).waitFor()
    assert.equal(await page.getByText(/We are fully booked/).count(), 0)
    assert.deepEqual(await cards.locator('h2').allInnerTexts(), ['E2E Deluxe Room', 'E2E Suite'])
    assert.equal(await page.getByText('Not available for your dates').count(), 0)
    // a check-out before the check-in is explained instead of answered
    await search(62, 60)
    await page.locator('[role="alert"]', { hasText: /check-out date must be after/i }).waitFor()
    assert.equal(await page.getByText(/Rooms are available|We are fully booked|Not available for your dates/).count(), 0)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await admin.saveContent(c => { c.properties.find(p => p.id === '1').bookedDates = [] })
  }
})

test('if the content API fails the pages still render (no blank page) and recover when it is back', async () => {
  const page = await newPage()
  let fail = true
  await page.route('**/api/content', route => (fail ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"success":false,"error":"The database is not reachable right now."}' }) : route.continue()))
  for (const p of ['/', '/Gallery', '/property/1', '/contact']) {
    await page.goto(BASE + p)
    await page.waitForTimeout(500)
    assert.ok((await page.evaluate(() => document.body.innerText.trim().length)) > 200, `${p} is not blank`)
  }
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('phone: the menu locks page scrolling, stays on screen and closes with Esc; keyboard focus is visible', async () => {
  const page = await newPage(MOBILE)
  await page.goto(BASE)
  await page.evaluate(() => window.scrollTo(0, 40))
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await menu.waitFor()
  const y0 = await page.evaluate(() => scrollY)
  await page.mouse.wheel(0, 600)
  const cdp = await page.context().newCDPSession(page)
  for (const [type, y] of [['touchStart', 600], ['touchMove', 400], ['touchMove', 200], ['touchEnd', 200]])
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 30, y }] })
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => scrollY), y0, 'page did not scroll behind the menu')
  assert.ok(await menu.getByRole('button', { name: 'Close menu' }).isVisible())
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'detached' })
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden', 'scroll lock released')

  await page.keyboard.press('Tab')
  const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth}` })
  assert.match(outline, /solid [1-9]/, 'focused element has a visible outline')
  await page.context().close()
})

const fillEnquiry = async (page, name) => {
  await page.waitForLoadState('networkidle') // the form must be interactive before typing
  await page.locator('#enquiry-fullName').fill(name)
  await page.locator('#enquiry-phoneNumber').fill('+91 98765 43210')
  await page.locator('#enquiry-email').fill('guest@example.test')
  await page.locator('#enquiry-checkInDate').fill(isoDay(20))
  await page.locator('#enquiry-checkOutDate').fill(isoDay(22))
  await page.locator('#enquiry-message').fill('e2e enquiry')
}
const submit = page => page.locator('#enquiry button[type="submit"], form:has(#enquiry-fullName) button[type="submit"]').first()

test('property enquiry: one enquiry reaches the admin inbox even when the button is clicked repeatedly', async () => {
  const name = uniq('Guest')
  const page = await newPage()
  await page.goto(`${BASE}/property/1`)
  await fillEnquiry(page, name)
  const btn = submit(page)
  await btn.click({ clickCount: 3, delay: 25 }) // impatient triple-click
  await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
  const rows = await (await adminApi()).enquiries(name)
  assert.equal(rows.length, 1, 'exactly one enquiry stored')
  assert.equal(rows[0].propertyId, '1'); assert.equal(rows[0].checkIn, isoDay(20)); assert.equal(rows[0].checkOut, isoDay(22)); assert.equal(rows[0].status, 'new')
  assert.equal(page.context().emailCalls, 1, 'one email')
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('property enquiry: empty / invalid input is refused in the form; past dates cannot be chosen', async () => {
  const page = await newPage()
  let dialogs = 0; page.on('dialog', d => { dialogs++; d.dismiss() })
  await page.goto(`${BASE}/property/1`)
  await submit(page).click()
  await page.locator('#enquiry-fullName-error').waitFor()
  await fillEnquiry(page, '   ')
  await page.locator('#enquiry-checkInDate').fill('2020-01-01'); await page.locator('#enquiry-checkOutDate').fill('2020-01-03')
  await submit(page).click()
  await page.locator('#enquiry-checkInDate-error').waitFor()
  assert.equal(await page.locator('#enquiry-checkInDate').getAttribute('min'), isoDay(0))
  assert.equal(await page.getByRole('dialog').count(), 0, 'no success shown')
  assert.equal(dialogs, 0, 'no browser alert() popups')
  assert.equal(page.context().emailCalls || 0, 0)
  await page.context().close()
})

test('property enquiry: the visitor is told the truth — email down but saved = success; everything down = clear error, nothing lost', async () => {
  const name = uniq('EmailDown')
  let page = await newPage({ email: 'fail' })
  await page.goto(`${BASE}/property/1`)
  await fillEnquiry(page, name)
  await submit(page).click()
  await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
  assert.equal((await (await adminApi()).enquiries(name)).length, 1)
  await page.context().close()

  const name2 = uniq('AllDown')
  page = await newPage({ email: 'fail' })
  let dialogs = 0; page.on('dialog', d => { dialogs++; d.dismiss() })
  await page.route('**/api/v1/enquiries', route => route.abort())
  await page.goto(`${BASE}/property/1`)
  await fillEnquiry(page, name2)
  await submit(page).click()
  await page.locator('[role="alert"]', { hasText: /call|whatsapp|try again/i }).first().waitFor()
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert.equal(await page.locator('#enquiry-fullName').inputValue(), name2, 'the form keeps what was typed')
  assert.equal(dialogs, 0)
  assert.equal((await (await adminApi()).enquiries(name2)).length, 0)
  await page.context().close()
})

test('contact page form: validates, sends once, and the enquiry reaches the admin inbox', async () => {
  const name = uniq('Contact')
  const page = await newPage(MOBILE)
  await page.goto(`${BASE}/contact`)
  const form = page.locator('#contact-form')
  await page.waitForLoadState('networkidle')
  await form.locator('button[type="submit"]').click()
  await page.locator('#contact-name-error').waitFor()
  await page.locator('#contact-name').fill(name)
  await page.locator('#contact-phone').fill('9876543210')
  await page.locator('#contact-email').fill('guest@example.test')
  await page.locator('#contact-checkInDate').fill(isoDay(10))
  await page.locator('#contact-checkOutDate').fill(isoDay(12))
  await page.locator('#contact-message').fill('contact e2e')
  await form.locator('button[type="submit"]').click()
  await page.getByText(/sent successfully/i).first().waitFor()
  const rows = await (await adminApi()).enquiries(name)
  assert.equal(rows.length, 1); assert.equal(rows[0].source, 'contact')
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('Number of Rooms: chosen in the hotel enquiry form and in the contact form, it is stored with the enquiry and shown in the admin inbox', async () => {
  const name = uniq('RoomsCount'), name2 = uniq('RoomsCountContact')
  let page = await newPage()
  await page.goto(`${BASE}/property/1`)
  await fillEnquiry(page, name)
  const rooms = page.locator('#enquiry-numberOfRooms')
  assert.deepEqual((await rooms.locator('option').allInnerTexts()).slice(1), ['1 Room', '2 Rooms', '3 Rooms', '4 Rooms', '5 Rooms', '6 Rooms', '7 Rooms', '8 Rooms', '9 Rooms', '10 Rooms'])
  await rooms.selectOption('3')
  await page.locator('#enquiry-numberOfGuests').selectOption('6')
  await submit(page).click()
  await page.getByRole('dialog').getByText(/sent successfully/i).waitFor()
  assert.deepEqual(page.errors, [])
  await page.context().close()

  page = await newPage()
  await page.goto(`${BASE}/contact`)
  await page.waitForLoadState('networkidle')
  await page.locator('#contact-name').fill(name2)
  await page.locator('#contact-phone').fill('9876543210')
  await page.locator('#contact-email').fill('guest@example.test')
  await page.locator('#contact-checkInDate').fill(isoDay(14))
  await page.locator('#contact-checkOutDate').fill(isoDay(15))
  await page.locator('#contact-numberOfRooms').selectOption('2')
  await page.locator('#contact-form button[type="submit"]').first().click()
  await page.getByText(/sent successfully/i).first().waitFor()
  assert.deepEqual(page.errors, [])
  await page.context().close()

  const admin = await adminApi()
  let rows = await admin.enquiries(name)
  assert.equal(rows.length, 1); assert.equal(rows[0].rooms, '3'); assert.equal(rows[0].guests, '6')
  rows = await admin.enquiries(name2)
  assert.equal(rows.length, 1); assert.equal(rows[0].rooms, '2'); assert.equal(rows[0].source, 'contact')

  // the inbox tells the admin how many rooms are needed
  page = await newPage()
  await uiLogin(page)
  await page.locator('nav.adm-tabs button', { hasText: 'Enquiries' }).first().click()
  await page.getByText(name, { exact: false }).first().waitFor()
  await page.getByText(/Rooms needed:\s*3/).first().waitFor()
  await page.getByText(/Rooms needed:\s*2/).first().waitFor()
  await page.context().close()
})

test('restaurant block on the Rooms page: "View Full Menu" opens a dialog with the categories, dishes and prices; Esc closes it; it can be switched off', async () => {
  const admin = await adminApi()
  const before = (await admin.content()).site
  await admin.saveContent(c => { c.site.restaurant = { ...(c.site.restaurant || {}), show: true, title: 'E2E Kitchen', timings: '7 AM to 10 PM', menuNote: 'E2E taxes extra', menu: [
    { name: 'E2E Breakfast', items: [{ name: 'E2E Poha', price: '₹80', note: 'light' }, { name: 'E2E Paratha', price: '₹120', note: '' }] },
    { name: 'E2E Drinks', items: [{ name: 'E2E Lassi', price: '', note: '' }] },
  ] } })
  const page = await newPage(MOBILE)
  try {
    await page.goto(`${BASE}/Gallery`)
    const block = page.locator('section#restaurant')
    await block.getByRole('heading', { name: 'E2E Kitchen' }).waitFor()
    assert.equal(await page.getByRole('dialog').count(), 0, 'closed to start with')
    const open = block.getByRole('button', { name: 'View Full Menu' })
    await open.click()
    const menu = page.getByRole('dialog', { name: 'Our Menu' })
    await menu.waitFor()
    assert.match(await menu.innerText(), /7 AM to 10 PM/)
    assert.deepEqual(await menu.locator('[data-menu-category] h4').allTextContents(), ['E2E Breakfast', 'E2E Drinks'])
    assert.deepEqual(await menu.locator('[data-menu-category]').evaluateAll(els => els.map(e => e.querySelectorAll('[data-menu-item]').length)), [2, 1])
    const items = await menu.locator('[data-menu-item]').evaluateAll(els => els.map(e => [e.querySelector('.rs-dish')?.firstChild?.textContent, e.querySelector('.rs-dish small')?.textContent ?? '', e.querySelector('.rs-price')?.textContent ?? '']))
    assert.deepEqual(items, [['E2E Poha', 'light', '₹80'], ['E2E Paratha', '', '₹120'], ['E2E Lassi', '', '']], 'dish, note, price (no price shown when there is none)')
    assert.match(await menu.innerText(), /E2E taxes extra/)
    // it fits the phone and locks the page behind it
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll')
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'detached' })
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden', 'scroll lock released')
    assert.equal(await open.evaluate(el => el === document.activeElement), true, 'focus is back on the button')
    // the ✕ button closes it too
    await open.click()
    await menu.getByRole('button', { name: 'Close menu' }).click()
    await menu.waitFor({ state: 'detached' })
    assert.deepEqual(page.errors, [])

    // switched off in the admin → no block at all
    await admin.saveContent(c => { c.site.restaurant.show = false })
    await page.goto(`${BASE}/Gallery`)
    await page.locator('article[data-room]').first().waitFor()
    assert.equal(await page.locator('section#restaurant').count(), 0)
  } finally {
    await page.context().close()
    await admin.saveContent(c => { c.site = before })
  }
})

test('the map is shown once, on Contact Us ("Find <brand>" with the hotel address); room pages have no Location card or map', async () => {
  const admin = await adminApi()
  const before = (await admin.content()).properties.find(p => p.id === '1')
  const page = await newPage()
  try {
    // room pages (first room, and a chosen one): no map, no "Location" heading
    for (const path of ['/property/1', '/property/1?room=r2']) {
      await page.goto(BASE + path)
      await page.locator('#enquiry-fullName').waitFor()
      await page.waitForLoadState('networkidle')
      assert.equal(await page.locator('iframe').count(), 0, `${path}: no embedded map`)
      assert.equal(await page.getByRole('heading', { name: 'Location', exact: true }).count(), 0, `${path}: no Location card`)
      assert.equal(await page.locator('#location').count(), 0)
    }
    // Contact Us: exactly one, for the hotel
    await page.goto(`${BASE}/contact`)
    const loc = page.locator('section#location')
    await loc.getByRole('heading', { name: 'Find E2E Stays' }).waitFor()
    assert.match(await loc.innerText(), /Sohna Road, Gurgaon/)
    assert.equal(await page.locator('iframe').count(), 1, 'one map on the page')
    const map = loc.locator('iframe')
    assert.equal(await map.getAttribute('title'), 'Map showing E2E Stays')
    assert.equal(await map.getAttribute('src'), `https://www.google.com/maps?q=${encodeURIComponent('Sohna Road, Gurgaon')}&output=embed`)
    const link = loc.getByRole('link', { name: /Open in Google Maps/ })
    assert.equal(await link.getAttribute('href'), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Sohna Road, Gurgaon')}`)
    assert.equal(await link.getAttribute('target'), '_blank'); assert.match(await link.getAttribute('rel'), /noopener/)
    assert.doesNotMatch(await loc.innerText(), /Manesar|Noida/, 'never an old listing\'s address')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll')

    // a separate map place is used for the map, the address stays as text
    await admin.saveContent(c => { c.properties.find(p => p.id === '1').mapQuery = 'E2E Map Place, Gurgaon' })
    await page.goto(`${BASE}/contact`)
    await loc.locator('iframe').waitFor()
    assert.equal(await loc.locator('iframe').getAttribute('src'), `https://www.google.com/maps?q=${encodeURIComponent('E2E Map Place, Gurgaon')}&output=embed`)
    assert.match(await loc.innerText(), /Sohna Road, Gurgaon/)

    // no address and no map place → no block (it does not borrow one from the old listings)
    await admin.saveContent(c => { const p = c.properties.find(p => p.id === '1'); p.location = ''; p.cardLocation = ''; p.mapQuery = '' })
    await page.goto(`${BASE}/contact`)
    await page.locator('#contact-name').waitFor()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('section#location, iframe').count(), 0)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await admin.saveContent(c => { const p = c.properties.find(p => p.id === '1'); p.location = before.location; p.cardLocation = before.cardLocation; p.mapQuery = before.mapQuery })
  }
})
