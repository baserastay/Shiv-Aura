// Admin → website: what the admin saves must show on the public pages (fresh visitor, after reload) and be reversible.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { BASE, newPage, uiLogin, adminApi, closeBrowser, publicContent, uniq, isoDay } from './helpers.mjs'

after(closeBrowser)

const text = async path => { const page = await newPage(); await page.goto(BASE + path); await page.waitForTimeout(300); const t = await page.evaluate(() => document.body.innerText); const html = await page.content(); await page.context().close(); return { t, html } }

test('contact settings: the admin phone number and form texts are used on every page; old fixed numbers are gone', async () => {
  const admin = await adminApi()
  const before = (await admin.content()).contact
  await admin.saveContent(c => { c.contact = { ...c.contact, formTitle: 'E2E Form Title', buttonText: 'E2E Send', successTitle: 'E2E Thanks', phones: [{ number: '+91 91234 56789', whatsapp: '919123456789' }] } })
  for (const p of ['/', '/Gallery', '/contact', '/property/1', '/amenities']) {
    const { html } = await text(p)
    assert.ok(html.includes('919123456789'), `${p} links to the admin number`)
    for (const old of ['9211255393', '7903962473']) assert.equal(html.includes(old), false, `${p} still contains ${old}`)
  }
  for (const p of ['/contact', '/property/1']) {
    const { t } = await text(p)
    assert.match(t, /E2E Form Title/i, `${p} form title`); assert.match(t, /E2E Send/i, `${p} button text`)
  }
  await admin.saveContent(c => { c.contact = before })
  assert.ok((await text('/')).html.includes('919000000001'), 'reversed')
})

test('hotel edits: title (tab title), booked dates, hide and order show on the site and reverse; the first visible listing is always the hotel', async () => {
  const admin = await adminApi()
  const title = uniq('Renamed Hotel')
  // which hotel the room cards on the Rooms page belong to
  const shownHotel = async () => { const page = await newPage(); await page.goto(`${BASE}/Gallery`); const el = page.locator('[data-hotel]'); await el.waitFor(); const id = await el.getAttribute('data-hotel'); const rooms = await page.locator('article[data-room] h2').allInnerTexts(); await page.context().close(); return { id, rooms } }
  try {
    await admin.saveContent(c => { const p = c.properties.find(p => p.id === '1'); p.title = title; p.cardTitle = title; p.bookedDates = [isoDay(5), isoDay(6)] })
    // the page itself is about the room (and the brand); the hotel's name is its tab title
    const hotelPage = await text('/property/1')
    assert.match(hotelPage.html, new RegExp(`<title>${title} \\|`), 'new name in the tab title')
    assert.match(hotelPage.t, /E2E Deluxe Room/)
    assert.deepEqual((await publicContent()).properties.find(p => p.id === '1').bookedDates, [isoDay(5), isoDay(6)].sort())
    assert.deepEqual(await shownHotel(), { id: '1', rooms: ['E2E Deluxe Room', 'E2E Suite'] })

    // hidden: it leaves the site, and the next visible listing takes its place as the hotel
    await admin.saveContent(c => { c.properties.find(p => p.id === '1').hidden = true })
    assert.equal((await fetch(`${BASE}/property/1`)).status, 404)
    assert.equal((await fetch(`${BASE}/property/2`)).status, 200, 'the next visible listing is now the hotel')
    assert.equal((await fetch(`${BASE}/property/3`)).status, 404)
    // (it has no room categories of its own, so the site's room types are offered)
    assert.deepEqual(await shownHotel(), { id: '2', rooms: ['Standard', 'Deluxe', 'Super Deluxe'] })

    // order: whichever listing comes first is the hotel
    await admin.saveContent(c => { c.properties.find(p => p.id === '1').hidden = false; c.properties.reverse() })
    assert.deepEqual((await publicContent()).properties.map(p => p.id), ['3', '2', '1'], 'new order is stored')
    assert.equal((await fetch(`${BASE}/property/3`)).status, 200)
    assert.equal((await fetch(`${BASE}/property/1`)).status, 404)
    assert.equal((await shownHotel()).id, '3')
  } finally {
    await admin.saveContent(c => { c.properties.sort((a, b) => a.id - b.id); const p = c.properties.find(p => p.id === '1'); p.hidden = false; p.title = p.cardTitle = 'E2E City Hotel'; p.bookedDates = [] })
  }
  assert.deepEqual((await publicContent()).properties.map(p => p.id), ['1', '2', '3'])
  assert.equal((await fetch(`${BASE}/property/1`)).status, 200)
  assert.deepEqual(await shownHotel(), { id: '1', rooms: ['E2E Deluxe Room', 'E2E Suite'] })
})

test('delete the hotel → Recovery → restore through the admin UI; the public site follows each step; ids are never reused', async () => {
  const page = await newPage()
  page.on('dialog', d => d.accept())
  await uiLogin(page)
  await page.locator('nav.adm-tabs button', { hasText: 'Hotel, Rooms & Availability' }).first().click()
  await page.locator('[data-hotel-card]').getByRole('button', { name: 'Delete', exact: true }).click()
  const confirm = page.getByRole('dialog')
  if (await confirm.count()) await confirm.getByRole('button', { name: /delete|recovery|yes/i }).first().click()
  // the next listing moves up into the hotel card straight away
  await page.locator('[data-hotel-card] h3.pc-title', { hasText: 'E2E Pool Farmhouse Gurgaon' }).waitFor()
  await page.locator('button.hb-save').click()
  await page.getByText('Saved ✓').waitFor()
  const admin = await adminApi()
  let c = await admin.content()
  assert.deepEqual(c.properties.map(p => p.id), ['2', '3']); assert.deepEqual(c.trash.map(p => p.id), ['1'])
  assert.equal((await fetch(`${BASE}/property/1`)).status, 404)
  assert.equal((await publicContent()).properties.length, 2)

  await page.locator('nav.adm-tabs button', { hasText: 'Recovery' }).first().click()
  await page.getByRole('button', { name: /restore/i }).first().click()
  await page.locator('button.hb-save').click()
  await page.getByText('Saved ✓').waitFor()
  c = await admin.content()
  // restored to the front, where it was, so it is the hotel again
  assert.deepEqual(c.properties.map(p => p.id), ['1', '2', '3']); assert.equal(c.trash.length, 0)
  assert.equal((await fetch(`${BASE}/property/1`)).status, 200)
  assert.equal((await fetch(`${BASE}/property/2`)).status, 404)
  await page.locator('nav.adm-tabs button', { hasText: 'Hotel, Rooms & Availability' }).first().click()
  assert.deepEqual(await page.locator('[data-hotel-card] h3.pc-title').allInnerTexts(), ['E2E City Hotel'])
  await page.context().close()

  // a new property made after the highest id was permanently deleted must not get that id again
  const made = (await admin.post('/api/v1/admin/properties', { title: 'Temp' })).body.data
  await admin.del(`/api/v1/admin/properties/${made.id}`); await admin.del(`/api/v1/admin/properties/${made.id}/permanent`)
  const again = (await admin.post('/api/v1/admin/properties', { title: 'Temp 2' })).body.data
  assert.notEqual(again.id, made.id)
  assert.ok(Number((await admin.content()).nextPropertyId) > Number(again.id))
  await admin.del(`/api/v1/admin/properties/${again.id}`); await admin.del(`/api/v1/admin/properties/${again.id}/permanent`)
  assert.deepEqual((await admin.content()).properties.map(p => p.id), ['1', '2', '3'])
})

test('hero slides and reviews: changes show on the home page; a site with no hotel still renders', async () => {
  const admin = await adminApi()
  const full = await admin.content()
  const reviewer = uniq('Reviewer')
  await admin.saveContent(c => { c.reviews.items[0].reviewer = reviewer; c.hero.buttonText = 'E2E Explore' })
  const home = await text('/')
  assert.match(home.t, new RegExp(reviewer, 'i')); assert.match(home.t, /E2E Explore/i)

  await admin.saveContent(c => { c.hero.slides = []; c.reviews.items = []; for (const p of c.properties) p.hidden = true })
  try {
    const page = await newPage()
    for (const p of ['/', '/Gallery', '/contact']) { await page.goto(BASE + p); await page.waitForTimeout(300) }
    await page.goto(`${BASE}/Gallery`)
    await page.locator('[data-no-hotel]', { hasText: /our rooms will be listed here soon/i }).waitFor()
    assert.equal(await page.locator('[data-hotel], article[data-room]').count(), 0)
    await page.goto(BASE)
    await page.locator('[data-no-hotel]').waitFor()
    for (const id of ['1', '2', '3']) assert.equal((await fetch(`${BASE}/property/${id}`)).status, 404)
    assert.deepEqual(page.errors, [])
    await page.context().close()
  } finally {
    await admin.saveContent(c => { c.hero = full.hero; c.reviews = full.reviews; for (const p of c.properties) p.hidden = false })
  }
})

test('"Delete" then "Delete permanently" before saving really removes the property (it does not come back after a refresh)', async () => {
  const admin = await adminApi()
  const made = (await admin.post('/api/v1/admin/properties', { title: 'E2E Throwaway Stay', images: ['/Images/FarmStay/Gurgaon farm/Pool-1.png'] })).body.data
  const page = await newPage()
  page.on('dialog', d => d.accept())
  await uiLogin(page)
  await page.locator('nav.adm-tabs button', { hasText: 'Hotel, Rooms & Availability' }).first().click()
  // it is not the hotel, so it sits in the collapsed "Old listings"
  const old = page.locator('[data-old-listings]')
  await old.locator('summary').click()
  assert.equal(await old.locator('h3.pc-title').last().innerText(), 'E2E Throwaway Stay')
  await old.getByRole('button', { name: 'Delete', exact: true }).last().click() // newest card = the throwaway one
  let dlg = page.getByRole('dialog')
  if (await dlg.count()) await dlg.getByRole('button', { name: /delete|recovery|yes/i }).first().click()
  await page.locator('nav.adm-tabs button', { hasText: 'Recovery' }).first().click()
  await page.getByRole('button', { name: /delete permanently|delete forever/i }).first().click()
  dlg = page.getByRole('dialog')
  if (await dlg.count()) await dlg.getByRole('button', { name: /forever|permanent|delete/i }).first().click()
  await page.locator('button.hb-save').click()
  await page.getByText('Saved ✓').waitFor()
  const c = await admin.content()
  assert.equal([...c.properties, ...c.trash].some(p => p.id === made.id), false, 'gone from the site and from Recovery')
  assert.deepEqual(c.properties.map(p => p.id), ['1', '2', '3'], 'the hotel and the other listings are untouched')
  // and the panel can keep saving normally afterwards
  await page.locator('nav.adm-tabs button', { hasText: 'Hero' }).first().click()
  const t = await page.getByLabel('Hero title').inputValue()
  await page.getByLabel('Hero title').fill(t + '!')
  await page.locator('button.hb-save').click(); await page.getByText('Saved ✓').waitFor()
  await page.getByLabel('Hero title').fill(t)
  await page.locator('button.hb-save').click(); await page.getByText('Saved ✓').waitFor()
  await page.context().close()
})
