// Admin panel: login, tabs, saving, failure handling — in a real browser.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { BASE, ADMIN, newPage, uiLogin, adminApi, closeBrowser, publicContent, uniq, MOBILE } from './helpers.mjs'

after(closeBrowser)

const tab = (page, name) => page.locator('nav.adm-tabs button', { hasText: name }).first()
const saveBtn = page => page.locator('button.hb-save')

test('login: wrong password is refused, right one opens the panel, refresh keeps the session, logout ends it', async () => {
  const page = await newPage()
  await page.goto(`${BASE}/admin`)
  await page.locator('#adm-user').fill(ADMIN.username)
  await page.locator('input[type="password"]').fill('definitely-wrong-1')
  await page.locator('form button[type="submit"]').click()
  await page.getByText(/wrong id or password/i).waitFor()
  assert.equal(await page.getByRole('button', { name: /log ?out/i }).count(), 0)

  await uiLogin(page)
  await page.reload()
  await page.getByRole('button', { name: /log ?out/i }).first().waitFor()
  await page.getByRole('button', { name: /log ?out/i }).first().click()
  await page.locator('input[type="password"]').waitFor()
  const r = await page.evaluate(() => fetch('/api/admin/login').then(r => r.json()))
  assert.equal(r.loggedIn, false)
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('every admin tab is visible on a laptop screen and opens without errors', async () => {
  for (const width of [1024, 1366, 1920]) {
    const page = await newPage({ viewport: { width, height: 800 } })
    await uiLogin(page)
    const names = ['Overview', 'Hotel, Rooms & Availability', 'Site & Brand', 'Website Texts', 'Hero', 'What Our Guests Say', 'Trusted By', 'Send Us a Message', 'Enquiries', 'Admin team', 'Recovery']
    for (const n of names) {
      const box = await tab(page, n).boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= width, `tab "${n}" is fully on screen at ${width}px`)
    }
    if (width === 1366) for (const n of names) { await tab(page, n).click(); await page.waitForTimeout(250) }
    assert.deepEqual(page.errors, [], `no page errors at ${width}px`)
    await page.context().close()
  }
  // on a phone the long tab name is shortened to "Hotel"
  const phone = await newPage(MOBILE)
  await uiLogin(phone)
  const hotelTab = tab(phone, 'Hotel, Rooms & Availability')
  assert.equal(await hotelTab.locator('.tab-short').innerText(), 'Hotel')
  assert.equal(await hotelTab.locator('.tab-short').isVisible(), true); assert.equal(await hotelTab.locator('.tab-full').isVisible(), false)
  await hotelTab.click()
  await phone.getByRole('heading', { name: 'Your Hotel' }).waitFor()
  assert.deepEqual(phone.errors, [])
  await phone.context().close()
})

test('Hotel tab: the hotel card, the collapsed "Old listings", and no way to add a second hotel', async () => {
  const page = await newPage()
  await uiLogin(page)
  await tab(page, 'Hotel, Rooms & Availability').click()
  await page.getByRole('heading', { name: 'Your Hotel' }).waitFor()
  await page.getByText('One hotel with 2 room categories is shown on the website.').waitFor()
  // exactly one card for the hotel
  const card = page.locator('[data-hotel-card]')
  assert.deepEqual(await card.locator('h3.pc-title').allInnerTexts(), ['E2E City Hotel'])
  assert.equal(await card.getByRole('button', { name: 'Edit hotel & rooms' }).count(), 1)
  assert.equal(await card.getByText(/Not on the website|Hidden from website/).count(), 0)
  // a hotel exists → it cannot be set up a second time
  assert.equal(await page.getByRole('button', { name: /Set Up the Hotel|Add New Property/ }).count(), 0)
  // everything else is tucked away, closed, and marked as not on the website
  const old = page.locator('[data-old-listings]')
  assert.equal(await old.evaluate(d => d.open), false, 'closed until asked for')
  assert.equal((await old.locator('summary').innerText()).trim(), 'Old listings (2) — not shown on the website')
  assert.equal(await old.locator('h3.pc-title').first().isVisible(), false)
  await old.locator('summary').click()
  assert.deepEqual(await old.locator('h3.pc-title').allInnerTexts(), ['E2E Pool Farmhouse Gurgaon', 'E2E Garden Farmhouse Noida'])
  assert.equal(await old.getByText('Not on the website').count(), 2)
  assert.equal(await old.getByRole('button', { name: 'Edit', exact: true }).count(), 2)
  assert.equal(await old.getByRole('button', { name: 'Edit hotel & rooms' }).count(), 0)
  // the hotel editor opens from the card and "Back" returns to the list
  await card.getByRole('button', { name: 'Edit hotel & rooms' }).click()
  await page.locator('.ed-title h1', { hasText: 'E2E City Hotel' }).waitFor()
  await page.locator('[data-rooms-editor]').waitFor()
  assert.equal(await page.getByRole('button', { name: 'All properties' }).count(), 0)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await card.waitFor()
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('hotel editor: Room types first, "Hotel name" / address instead of the listing-card fields; an old listing still gets the full property editor', async () => {
  const api = await adminApi()
  const name = uniq('E2E Renamed Hotel')
  const page = await newPage()
  await uiLogin(page)
  try {
    await tab(page, 'Hotel, Rooms & Availability').click()
    await page.locator('[data-hotel-card]').getByRole('button', { name: 'Edit hotel & rooms' }).click()
    const main = page.locator('main')
    await page.locator('[data-rooms-editor]').waitFor()
    // the room types come before everything else (Availability, Hotel details…)
    const order = await page.evaluate(() => {
      const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
      const rooms = document.querySelector('[data-rooms-editor]')
      const h3 = t => [...document.querySelectorAll('main h3')].find(h => h.textContent.trim() === t)
      return { availability: after(rooms, h3('Availability')), details: after(rooms, document.querySelector('[data-hotel-details]')), firstCard: rooms.closest('main').querySelector('[data-rooms-editor], h3') === rooms || rooms.contains(rooms.closest('main').querySelector('h3')) }
    })
    assert.deepEqual(order, { availability: true, details: true, firstCard: true })
    const details = page.locator('[data-hotel-details]')
    await details.getByRole('heading', { name: 'Hotel details' }).waitFor()
    assert.equal(await details.getByLabel('Hotel name').inputValue(), 'E2E City Hotel')
    assert.equal(await details.getByLabel('Address (shown above the map)').inputValue(), 'Sohna Road, Gurgaon')
    await main.getByText('Hotel photos (used for a room that has no photos of its own)').first().waitFor()
    await main.getByRole('group', { name: 'Hotel amenities (used for a room that has no amenities of its own)' }).waitFor()
    // nothing of the old listing card / property page is asked for the hotel
    for (const label of ['Title', 'Location', 'Card title', 'Card location', 'Card price', 'Price (shown with /night)', "Bedrooms / rooms (0 = don't show)", "Bathrooms (0 = don't show)", 'Description'])
      assert.equal(await main.getByLabel(label, { exact: true }).count(), 0, `hotel editor has no "${label}" field`)
    for (const h of ['Home page card', 'Property page', 'Tags under the title'])
      assert.equal(await main.getByRole('heading', { name: h, exact: true }).count(), 0, `hotel editor has no "${h}" card`)
    assert.equal(await main.getByRole('heading', { name: 'Also listed on' }).count(), 0, 'no "Also listed on" links for the hotel')
    assert.equal(await main.getByLabel('Add a platform').count(), 0)

    // "Hotel name" renames the hotel (title and card title together); the website follows after Save
    await details.getByLabel('Hotel name').fill(name)
    await page.locator('.ed-title h1', { hasText: name }).waitFor()
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()
    const saved = (await api.content()).properties.find(p => p.id === '1')
    assert.equal(saved.title, name); assert.equal(saved.cardTitle, name)
    assert.match(await (await fetch(`${BASE}/property/1`)).text(), new RegExp(`<title>${name} \\|`))

    // an old listing keeps the old editor, old labels and all
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    const old = page.locator('[data-old-listings]')
    await old.locator('summary').click()
    await old.getByRole('button', { name: 'Edit', exact: true }).first().click()
    await page.locator('.ed-title h1', { hasText: 'E2E Pool Farmhouse Gurgaon' }).waitFor()
    assert.equal(await page.locator('[data-hotel-details]').count(), 0)
    await main.getByRole('heading', { name: 'Property page', exact: true }).waitFor()
    assert.equal(await main.getByLabel('Title', { exact: true }).inputValue(), 'E2E Pool Farmhouse Gurgaon')
    assert.equal(await main.getByLabel('Card price', { exact: true }).inputValue(), '₹10,000 / night')
    assert.equal(await main.getByLabel("Bedrooms / rooms (0 = don't show)", { exact: true }).inputValue(), '3')
    for (const label of ['Location', 'Card title', 'Price (shown with /night)', "Bathrooms (0 = don't show)", 'Description'])
      assert.equal(await main.getByLabel(label, { exact: true }).count(), 1, `old listing editor has "${label}"`)
    assert.equal(await main.getByLabel('Hotel name').count(), 0)
    await main.getByRole('heading', { name: 'Home page card', exact: true }).waitFor()
    await main.getByRole('heading', { name: 'Also listed on' }).waitFor() // the "Also on" links are still editable for an old listing
    assert.equal(await main.getByLabel('Add a platform').count(), 1)
    // there the room types come after Availability, as before
    assert.equal(await page.evaluate(() => !!([...document.querySelectorAll('main h3')].find(h => h.textContent.trim() === 'Availability').compareDocumentPosition(document.querySelector('[data-rooms-editor]')) & Node.DOCUMENT_POSITION_FOLLOWING)), true)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    await (await adminApi()).saveContent(c => { const p = c.properties.find(p => p.id === '1'); p.title = p.cardTitle = 'E2E City Hotel' })
  }
})

test('Hotel tab: "Create the <brand> hotel & hide old listings" makes one new hotel with the room types; nothing is public until Save', async () => {
  const api = await adminApi()
  const page = await newPage()
  await uiLogin(page)
  try {
    await tab(page, 'Hotel, Rooms & Availability').click()
    // three listings are visible, so the panel explains that only the first is on the website
    const banner = page.locator('[data-make-hotel]')
    assert.match(await banner.innerText(), /shows “E2E City Hotel”, the first of your 3 old listings/)
    await banner.getByRole('button', { name: 'Create the E2E Stays hotel & hide old listings' }).click()
    // its editor opens, with the site's room types ready to price
    await page.locator('.ed-title h1', { hasText: 'E2E Stays' }).waitFor()
    const ed = page.locator('[data-rooms-editor]')
    await ed.getByText('3 room types are shown on the website.').waitFor()
    // not saved yet: the website is unchanged
    assert.deepEqual((await publicContent()).properties.map(p => p.id), ['1', '2', '3'])
    assert.equal((await fetch(`${BASE}/property/1`)).status, 200)
    await saveBtn(page).click()
    await page.getByText('Saved ✓').waitFor()

    const c = await api.content()
    const made = c.properties[0]
    assert.equal(made.title, 'E2E Stays'); assert.equal(made.hidden, false); assert.ok(!['1', '2', '3'].includes(made.id), 'a new id')
    assert.deepEqual(made.rooms.map(r => r.name), ['Standard', 'Deluxe', 'Super Deluxe'])
    for (const r of made.rooms) assert.deepEqual(r.features, ['1 Private Bathroom', '1 Private Balcony'], `${r.name}: starting highlights`)
    assert.deepEqual(c.properties.slice(1).map(p => [p.id, p.hidden]), [['1', true], ['2', true], ['3', true]], 'old listings are hidden, not deleted')
    assert.equal(c.trash.length, 0)
    assert.deepEqual((await publicContent()).properties.map(p => p.id), [made.id])
    assert.equal((await fetch(`${BASE}/property/${made.id}`)).status, 200)
    assert.equal((await fetch(`${BASE}/property/1`)).status, 404, 'the previous hotel is no longer public')

    const visitor = await newPage()
    await visitor.goto(`${BASE}/Gallery`)
    await visitor.locator(`[data-hotel="${made.id}"]`).waitFor()
    assert.deepEqual(await visitor.locator('article[data-room] h2').allInnerTexts(), ['Standard', 'Deluxe', 'Super Deluxe'])
    await visitor.goto(`${BASE}/property/${made.id}`)
    await visitor.locator('h1', { hasText: 'Standard Room' }).first().waitFor() // the page of its first room
    assert.match(await visitor.title(), /E2E Stays/)
    assert.deepEqual(visitor.errors, [])
    await visitor.context().close()

    // back in the list: one hotel, three old listings, and the banner is gone
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    assert.deepEqual(await page.locator('[data-hotel-card] h3.pc-title').allInnerTexts(), ['E2E Stays'])
    assert.match(await page.locator('[data-old-listings] summary').innerText(), /Old listings \(3\)/)
    assert.equal(await page.locator('[data-make-hotel]').count(), 0)
    assert.deepEqual(page.errors, [])
  } finally {
    await page.context().close()
    // back to the seeded state: remove the new hotel for good and show the three listings again
    const a = await adminApi()
    await a.saveContent(c => { c.properties = c.properties.filter(p => ['1', '2', '3'].includes(p.id)); for (const p of c.properties) p.hidden = false })
    await a.saveContent(c => { c.trash = [] })
  }
})

test('editing the hero title and saving shows on the public home page, survives reload, and can be reversed', async () => {
  const before = (await publicContent()).hero.title
  const title = uniq('Hero title')
  const page = await newPage()
  await uiLogin(page)
  await tab(page, 'Hero').click()
  await page.getByLabel('Hero title').fill(title)
  await saveBtn(page).click()
  await page.getByText('Saved ✓').waitFor()
  assert.equal((await publicContent()).hero.title, title, 'stored')

  const visitor = await newPage()
  await visitor.goto(BASE)
  await visitor.getByText(title).first().waitFor()
  await visitor.context().close()

  await page.reload() // persistence in the panel itself
  await tab(page, 'Hero').click()
  assert.equal(await page.getByLabel('Hero title').inputValue(), title)
  await page.getByLabel('Hero title').fill(before)
  await saveBtn(page).click()
  await page.getByText('Saved ✓').waitFor()
  assert.equal((await publicContent()).hero.title, before, 'reversed')
  await page.context().close()
})

test('text typed while a slow save is in flight stays "unsaved" and is sent by the next save (no silent loss)', async () => {
  const before = (await publicContent()).hero.title
  const page = await newPage()
  await uiLogin(page)
  await tab(page, 'Hero').click()
  let puts = 0
  await page.route('**/api/content', async route => {
    if (route.request().method() !== 'PUT') return route.continue()
    if (++puts === 1) await new Promise(r => setTimeout(r, 2500))
    return route.continue()
  })
  const input = page.getByLabel('Hero title')
  await input.fill(before + ' AAA')
  await saveBtn(page).click()
  await page.getByText('Saving…').first().waitFor()
  assert.equal(await saveBtn(page).isDisabled(), true, 'Save is disabled while saving')
  await input.fill(before + ' AAA BBB')
  await page.waitForFunction(() => !document.querySelector('button.hb-save')?.disabled, null, { timeout: 15_000 })
  assert.equal((await publicContent()).hero.title, before + ' AAA', 'first save stored the first text')
  assert.equal(await saveBtn(page).isEnabled(), true, 'the newer edit is still unsaved')
  await saveBtn(page).click()
  await page.getByText('Saved ✓').waitFor()
  assert.equal((await publicContent()).hero.title, before + ' AAA BBB')
  await input.fill(before)
  await saveBtn(page).click()
  await page.getByText('Saved ✓').waitFor()
  await page.context().close()
})

test('a failed save says so in red, keeps the edit, and Save stays reachable on a phone', async () => {
  const page = await newPage(MOBILE)
  await uiLogin(page)
  await tab(page, 'Hero').click()
  await page.route('**/api/content', route => (route.request().method() === 'PUT' ? route.abort() : route.continue()))
  const input = page.getByLabel('Hero title')
  const value = (await input.inputValue()) + ' x'
  await input.fill(value)
  await saveBtn(page).click()
  await page.locator('.adm-errbar', { hasText: /save failed/i }).waitFor()
  const box = await saveBtn(page).boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 390, 'Save button is on screen')
  assert.equal(await saveBtn(page).isEnabled(), true)
  assert.equal(await input.inputValue(), value, 'edit kept')
  await page.context().close()
})

test('when the content cannot be loaded the panel shows an error with Retry instead of a blank page', async () => {
  const page = await newPage()
  let fail = true
  await page.route('**/api/content', route => (route.request().method() === 'GET' && fail ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"success":false,"error":"down"}' }) : route.continue()))
  await page.goto(`${BASE}/admin`)
  await page.locator('#adm-user').fill(ADMIN.username)
  await page.locator('input[type="password"]').fill(ADMIN.password)
  await page.locator('form button[type="submit"]').click()
  await page.getByText(/couldn't load the website content/i).waitFor()
  fail = false
  await page.getByRole('button', { name: /retry|try again/i }).first().click()
  await page.locator('nav.adm-tabs').waitFor()
  assert.deepEqual(page.errors, [])
  await page.context().close()
})

test('an expired session while editing asks to log in again and keeps the unsaved edit', async () => {
  const page = await newPage()
  await uiLogin(page)
  await tab(page, 'Hero').click()
  const input = page.getByLabel('Hero title')
  const before = await input.inputValue()
  await input.fill(before + ' kept')
  await (await adminApi()).del('/api/admin/login') // logs this admin out everywhere
  await saveBtn(page).click()
  await page.locator('input[type="password"]').waitFor()
  await page.locator('#adm-user').fill(ADMIN.username)
  await page.locator('input[type="password"]').fill(ADMIN.password)
  await page.locator('form button[type="submit"]').click()
  await tab(page, 'Hero').waitFor()
  await tab(page, 'Hero').click()
  assert.equal(await page.getByLabel('Hero title').inputValue(), before + ' kept')
  await page.context().close()
})

test('two admin tabs: the second (stale) save is refused instead of overwriting the first', async () => {
  const a = await newPage(), b = await newPage()
  await uiLogin(a); await uiLogin(b)
  const before = (await publicContent()).hero.title
  await tab(a, 'Hero').click(); await tab(b, 'Hero').click()
  await a.getByLabel('Hero title').fill(before + ' from A')
  await saveBtn(a).click(); await a.getByText('Saved ✓').waitFor()
  let alerted = ''
  b.on('dialog', d => { alerted = d.message(); d.accept() })
  await b.getByLabel('Hero title').fill(before + ' from B')
  await saveBtn(b).click()
  await b.getByText(/not saved/i).first().waitFor()
  assert.match(alerted, /another tab|another admin|changed/i)
  assert.equal((await publicContent()).hero.title, before + ' from A')
  await (await adminApi()).saveContent(c => { c.hero.title = before })
  await a.context().close(); await b.context().close()
})
