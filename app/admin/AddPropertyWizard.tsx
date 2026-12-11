'use client'
import { useEffect, useState } from 'react'
import type { PropertyItem, Faq, RoomCategory } from '@/lib/types'
import { newRoom, addRoomTypes } from '@/lib/rooms'
import { DEFAULT_PROPERTY_TYPE } from '@/lib/propertyTypes'

/* ---------- presets (taken from the existing properties) ---------- */
const AMENITY_PRESETS = [
  '❄️ Air conditioning in all rooms',
  '📶 Free high-speed Wi-Fi',
  '🍳 Breakfast available',
  '🛎️ 24-hour front desk',
  '🧹 Daily housekeeping',
  '🍽️ Room service',
  '📺 Smart TV in every room',
  '♨️ Hot water round the clock',
  '🧴 Fresh towels & toiletries',
  '🚗 Free parking',
  '🛗 Lift / elevator',
  '🔌 Power backup',
  '🍴 In-house restaurant',
  '🏊 Swimming pool',
  '🏋️ Fitness centre',
  '🧺 Laundry service',
  '🚕 Airport / station pick-up on request',
  '📹 CCTV in common areas',
]
const DEFAULT_RULES = [
  'Check-in after 12 PM, check-out before 11 AM',
  'A valid government photo ID is required for every guest at check-in',
  'Any damage to hotel property will be charged',
]
const defaultFaqs = (pool: boolean, maxGuests: string): Faq[] => [
  { question: 'What is the check-in and check-out time?', answer: 'Check-in after 12:00 PM, check-out before 11:00 AM. Early check-in and late check-out are subject to availability.' },
  { question: 'Is parking available?', answer: 'Yes, free parking is available for guests.' },
  { question: 'Which ID proofs are accepted?', answer: 'Any valid government photo ID (Aadhaar, passport, driving licence or voter ID) for every guest.' },
  ...(pool ? [{ question: 'Is the swimming pool private?', answer: 'Yes, the swimming pool is private and exclusively for guests.' }] : []),
  ...(maxGuests ? [{ question: 'What is the maximum occupancy?', answer: `This property can comfortably accommodate up to ${maxGuests} guests.` }] : []),
]

const inr = (n: string) => (Number(n) ? Number(n).toLocaleString('en-IN') : '')

async function upload(files: FileList | null): Promise<string[]> {
  if (!files?.length) return []
  const fd = new FormData()
  Array.from(files).forEach(f => fd.append('files', f))
  try {
    const r = await fetch('/api/upload', { method: 'POST', body: fd })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { alert(d.error || (r.status === 401 ? 'Session expired, please log in again.' : 'Upload failed')); return [] }
    return d.urls ?? []
  } catch { alert('Upload failed — is the server running?'); return [] }
}

type Draft = {
  title: string; propertyType: string; location: string; mapQuery: string
  price: string; bedrooms: string; bathrooms: string; guestsMin: string; guestsMax: string; pool: boolean
  images: string[]; description: string; amenities: string[]; houseRules: string[]; faqs: Faq[]; faqsTouched: boolean
  rooms: RoomCategory[]
  publish: boolean
}
const EMPTY: Draft = {
  title: '', propertyType: DEFAULT_PROPERTY_TYPE, location: '', mapQuery: '',
  price: '', bedrooms: '0', bathrooms: '0', guestsMin: '', guestsMax: '', pool: false,
  images: [], description: '', amenities: [], houseRules: DEFAULT_RULES, faqs: [], faqsTouched: false,
  rooms: [],
  publish: true,
}

const STEPS = ['Basics', 'Rooms', 'Photos', 'Details', 'Rules & FAQs', 'Review'] as const
// step numbers, so the checks below read by name
const ST = { basics: 0, rooms: 1, photos: 2, details: 3, rules: 4, review: 5 } as const

export default function AddPropertyWizard({ newId, onCancel, onCreate, roomTypes }: {
  newId: string
  /** room types offered on the site (Standard, Deluxe, Super Deluxe…): the new property starts with all of them */
  roomTypes: string[]
  onCancel: () => void
  onCreate: (p: PropertyItem) => void
}) {
  const [START] = useState<Draft>(() => ({ ...EMPTY, rooms: addRoomTypes([], roomTypes) }))
  const [d, setD] = useState<Draft>(START)
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [custom, setCustom] = useState('')
  // editing a field clears that field's red error (it is checked again on Next)
  const ERR_KEY: Record<string, string> = { guestsMin: 'guests', guestsMax: 'guests' }
  const set = (p: Partial<Draft>) => {
    setD(x => ({ ...x, ...p }))
    setErrors(e => {
      const keys = Object.keys(p).map(k => ERR_KEY[k] ?? k).filter(k => e[k])
      if (!keys.length) return e
      const n = { ...e }; keys.forEach(k => { delete n[k] }); return n
    })
  }

  // Esc closes (with a check if something was typed)
  const dirty = JSON.stringify(d) !== JSON.stringify(START)
  const close = () => { if (!dirty || confirm('Discard this new property?')) onCancel() }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  // lock background scroll
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [])

  const guestsText = d.guestsMin && d.guestsMax ? `${d.guestsMin}-${d.guestsMax} Guests` : d.guestsMax ? `Up to ${d.guestsMax} Guests` : ''
  const priceText = d.price ? `Starting From ₹${inr(d.price)}` : ''

  const validate = (s: number) => {
    const e: Record<string, string> = {}
    if (s === 0) {
      if (d.title.trim().length < 3) e.title = 'Enter the property name (at least 3 characters)'
      if (!d.location.trim()) e.location = 'Enter the location shown to guests'
      if (!Number(d.price) || Number(d.price) < 100) e.price = 'Enter the lowest price per night (₹100 or more)'
      if (Number(d.price) > 10000000) e.price = 'Price looks too high'
      const b = Number(d.bedrooms), ba = Number(d.bathrooms)
      if (!Number.isInteger(b) || b < 0 || b > 50) e.bedrooms = '0–50'
      if (!Number.isInteger(ba) || ba < 0 || ba > 50) e.bathrooms = '0–50'
      const gMin = Number(d.guestsMin), gMax = Number(d.guestsMax)
      if (!d.guestsMax || !Number.isInteger(gMax) || gMax < 1) e.guests = 'Enter the maximum number of guests in one booking'
      else if (d.guestsMin && (!Number.isInteger(gMin) || gMin < 1 || gMin > gMax)) e.guests = 'Minimum must be between 1 and the maximum'
    }
    if (s === ST.rooms && d.rooms.some(r => !r.name.trim())) e.rooms = 'Give every room type a name (or remove the empty row)'
    if (s === ST.photos && d.images.length === 0) e.images = 'Add at least one photo — the first photo is the cover shown on the website'
    if (s === ST.details && d.description.trim().length < 30) e.description = 'Write a short description (at least 30 characters)'
    setErrors(e)
    return Object.keys(e).length === 0
  }
  const next = () => {
    if (!validate(step)) return
    // pre-fill FAQs from the basics the first time we reach that step
    if (step === ST.details && !d.faqsTouched) set({ faqs: defaultFaqs(d.pool, d.guestsMax) })
    setStep(s => Math.min(s + 1, STEPS.length - 1))
  }
  const back = () => { setErrors({}); setStep(s => Math.max(0, s - 1)) }
  const goTo = (i: number) => { if (i < step) { setErrors({}); setStep(i) } }

  const create = () => {
    for (let s = 0; s <= ST.details; s++) if (!validate(s)) { setStep(s); return }
    setBusy(true)
    const p: PropertyItem = {
      id: newId,
      title: d.title.trim(), location: d.location.trim(), price: priceText,
      bedrooms: Number(d.bedrooms), bathrooms: Number(d.bathrooms),
      images: d.images, description: d.description.trim(),
      amenities: d.amenities.filter(a => a.trim()),
      faqs: d.faqs.filter(f => f.question.trim() && f.answer.trim()),
      cardTitle: d.title.trim(), cardLocation: d.location.trim(), cardPrice: `${priceText} / night`, coverImage: d.images[0],
      rooms: d.rooms.map(r => ({ ...r, name: r.name.trim(), price: r.price.trim() ? (/^\d[\d,]*$/.test(r.price.trim()) ? `₹${inr(r.price.replace(/,/g, ''))}` : r.price.trim()) : '' })),
      bookedDates: [],
      propertyType: d.propertyType.trim() || DEFAULT_PROPERTY_TYPE, guests: guestsText,
      showPool: d.pool, poolLabel: 'Swimming Pool',
      houseRules: d.houseRules.filter(r => r.trim()),
      mapQuery: d.mapQuery.trim(),
      hidden: !d.publish,
    }
    onCreate(p)
  }

  const move = (i: number, dir: number) => {
    const a = [...d.images]; const j = i + dir; if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]; set({ images: a })
  }
  const [drag, setDrag] = useState<number | null>(null)
  const addFiles = async (files: FileList | null) => { setBusy(true); const u = await upload(files); setBusy(false); if (u.length) { set({ images: [...d.images, ...u] }); setErrors(e => ({ ...e, images: '' })) } }

  const Err = ({ k }: { k: string }) => errors[k] ? <div className="wz-err">{errors[k]}</div> : null

  return (
    <div className="wz-overlay" onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
      <style>{CSS}</style>
      <div className="wz" role="dialog" aria-modal="true" aria-label="Add new property">
        {/* header */}
        <div className="wz-head">
          <div>
            <h2>Add new property</h2>
            <p>Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
          </div>
          <button className="wz-x" onClick={close} aria-label="Close">✕</button>
        </div>
        {/* stepper */}
        <ol className="wz-steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''} onClick={() => goTo(i)}>
              <span className="n">{i < step ? '✓' : i + 1}</span><span className="t">{s}</span>
            </li>
          ))}
        </ol>

        <div className="wz-body">
          {step === 0 && (
            <div className="wz-grid">
              <label className="full">Property name *
                <input value={d.title} placeholder="e.g. Grand Residency, Sector 29 Gurgaon" onChange={e => set({ title: e.target.value })} className={errors.title ? 'bad' : ''} maxLength={200} autoFocus />
                <Err k="title" />
              </label>
              <label>Location shown to guests *
                <input value={d.location} placeholder="e.g. Sector 29, Gurgaon" onChange={e => set({ location: e.target.value })} className={errors.location ? 'bad' : ''} />
                <Err k="location" />
              </label>
              <label>Lowest price per night (₹) *
                <div className="wz-prefix"><span>₹</span><input inputMode="numeric" value={d.price} placeholder="10000" onChange={e => set({ price: e.target.value.replace(/\D/g, '').slice(0, 8) })} className={errors.price ? 'bad' : ''} /></div>
                {d.price && !errors.price && <small>Shown as “{priceText}/night”</small>}
                <Err k="price" />
              </label>
              <div className="wz-row">
                <label>Total rooms <span className="opt">0 = hide</span>
                  <div className="wz-step"><button type="button" onClick={() => set({ bedrooms: String(Math.max(0, Number(d.bedrooms) - 1)) })}>−</button><input inputMode="numeric" value={d.bedrooms} onChange={e => set({ bedrooms: e.target.value.replace(/\D/g, '').slice(0, 2) })} /><button type="button" onClick={() => set({ bedrooms: String(Math.min(50, Number(d.bedrooms) + 1)) })}>+</button></div>
                  <Err k="bedrooms" />
                </label>
                <label>Bathrooms <span className="opt">0 = hide</span>
                  <div className="wz-step"><button type="button" onClick={() => set({ bathrooms: String(Math.max(0, Number(d.bathrooms) - 1)) })}>−</button><input inputMode="numeric" value={d.bathrooms} onChange={e => set({ bathrooms: e.target.value.replace(/\D/g, '').slice(0, 2) })} /><button type="button" onClick={() => set({ bathrooms: String(Math.min(50, Number(d.bathrooms) + 1)) })}>+</button></div>
                  <Err k="bathrooms" />
                </label>
              </div>
              <label>Guests per booking (min – max) *
                <div className="wz-row tight">
                  <input inputMode="numeric" placeholder="Min" value={d.guestsMin} onChange={e => set({ guestsMin: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                  <input inputMode="numeric" placeholder="Max" value={d.guestsMax} onChange={e => set({ guestsMax: e.target.value.replace(/\D/g, '').slice(0, 4) })} className={errors.guests ? 'bad' : ''} />
                </div>
                {guestsText && !errors.guests && <small>Shown as “{guestsText}” · used by the website search</small>}
                <Err k="guests" />
              </label>
              <label className="wz-check full">
                <input type="checkbox" checked={d.pool} onChange={e => set({ pool: e.target.checked })} /> Has a swimming pool (shows the “Swimming Pool” tag)
              </label>
              <label className="full">Address for Google Map <span className="opt">optional</span>
                <input value={d.mapQuery} placeholder="e.g. Grand Residency, Sector 29, Gurgaon, Haryana" onChange={e => set({ mapQuery: e.target.value })} />
                <small>Leave empty to hide the map on the property page</small>
              </label>
            </div>
          )}

          {step === ST.rooms && (() => {
            const putRoom = (i: number, patch: Partial<RoomCategory>) => { set({ rooms: d.rooms.map((r, k) => (k === i ? { ...r, ...patch } : r)) }); setErrors(e => ({ ...e, rooms: '' })) }
            const addRoom = (name = '') => set({ rooms: [...d.rooms, { ...newRoom(d.rooms), name }] })
            const unused = roomTypes.filter(n => !d.rooms.some(r => r.name.trim().toLowerCase() === n.toLowerCase()))
            return (
              <div>
                <p className="wz-hint" style={{ marginTop: 0 }}>
                  These are the room types guests can book here. Fill in the price of each one, rename them if you like, and remove the ones this property does not have.
                  Photos, size and amenities of each room can be added after creating.
                </p>
                {d.rooms.map((r, i) => (
                  <div key={r.id} className="wz-faq wz-room">
                    <div className="wz-row tight">
                      <input aria-label={`Room type ${i + 1} name`} value={r.name} placeholder="Room type, e.g. Deluxe" maxLength={120} onChange={e => putRoom(i, { name: e.target.value })} />
                      <button type="button" className="wz-btn del" onClick={() => set({ rooms: d.rooms.filter((_, k) => k !== i) })} aria-label={`Remove room type ${i + 1}`}>✕</button>
                    </div>
                    <div className="wz-row tight" style={{ marginTop: 8 }}>
                      <input aria-label={`Room type ${i + 1} price per night`} inputMode="numeric" value={r.price} placeholder="Price / night, e.g. 4500" maxLength={100} onChange={e => putRoom(i, { price: e.target.value })} />
                      <input aria-label={`Room type ${i + 1} guests`} value={r.guests} placeholder="Guests, e.g. 2 Adults" maxLength={60} onChange={e => putRoom(i, { guests: e.target.value })} />
                      <input aria-label={`Room type ${i + 1} bed`} value={r.bed} placeholder="Bed, e.g. 1 King Bed" maxLength={80} onChange={e => putRoom(i, { bed: e.target.value })} />
                    </div>
                  </div>
                ))}
                <Err k="rooms" />
                <div className="wz-chips" style={{ marginTop: 10 }}>
                  <button type="button" className="wz-btn primary" onClick={() => addRoom()}>+ Add room type</button>
                  {unused.map(n => <button type="button" key={n} className="chip" onClick={() => addRoom(n)}>+ {n}</button>)}
                </div>
                <small className="wz-hint">{d.rooms.length === 0 ? 'No room types — the property is booked as a whole' : d.rooms.length === 1 ? '1 room type' : `${d.rooms.length} room types`}</small>
              </div>
            )
          })()}

          {step === ST.photos && (
            <div>
              <label className={'wz-drop' + (busy ? ' busy' : '')} role="button" tabIndex={0}
                onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.querySelector('input')?.click() } }}
                onDragOver={e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }}
                onDrop={e => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files) } }}>
                <input type="file" accept="image/*" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
                <b>{busy ? 'Uploading…' : 'Click to upload photos'}</b>
                <span>or drag & drop images here · JPG, PNG, WebP</span>
              </label>
              <Err k="images" />
              {d.images.length > 0 && <p className="wz-hint">Drag to reorder. The <b>first photo is the cover</b> on the website.</p>}
              <div className="wz-photos">
                {d.images.map((src, i) => (
                  <div key={src + i} className={'wz-ph' + (drag === i ? ' drag' : '')} draggable
                    onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => { e.preventDefault(); if (drag !== null && drag !== i) { const a = [...d.images]; const [x] = a.splice(drag, 1); a.splice(i, 0, x); set({ images: a }) } setDrag(null) }}>
                    <img src={src} alt="" draggable={false} />
                    {i === 0 && <span className="cover">Cover</span>}
                    <div className="ctl">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left">‹</button>
                      <button type="button" onClick={() => set({ images: d.images.filter((_, k) => k !== i) })} aria-label="Remove">✕</button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === d.images.length - 1} aria-label="Move right">›</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === ST.details && (
            <div>
              <label className="full">About this property *
                <textarea rows={6} value={d.description} placeholder="Describe the property: rooms, dining, location, what is nearby, who it suits (families, couples, business travellers)…" onChange={e => set({ description: e.target.value })} className={errors.description ? 'bad' : ''} />
                <small>{d.description.trim().length} characters</small>
                <Err k="description" />
              </label>
              <div className="wz-label">Amenities <span className="opt">tap to add / remove</span></div>
              <div className="wz-chips">
                {[...AMENITY_PRESETS, ...d.amenities.filter(a => !AMENITY_PRESETS.includes(a))].map(a => {
                  const on = d.amenities.includes(a)
                  return <button type="button" key={a} className={'chip' + (on ? ' on' : '')} onClick={() => setD(x => ({ ...x, amenities: x.amenities.includes(a) ? x.amenities.filter(y => y !== a) : [...x.amenities, a] }))}>{on ? '✓ ' : '+ '}{a}</button>
                })}
              </div>
              <div className="wz-row tight" style={{ marginTop: 10 }}>
                <input value={custom} placeholder="Add your own, e.g. 🧖 Spa" onChange={e => setCustom(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && custom.trim()) { e.preventDefault(); if (!d.amenities.includes(custom.trim())) set({ amenities: [...d.amenities, custom.trim()] }); setCustom('') } }} />
                <button type="button" className="wz-btn" onClick={() => { if (custom.trim() && !d.amenities.includes(custom.trim())) set({ amenities: [...d.amenities, custom.trim()] }); setCustom('') }}>Add</button>
              </div>
              <small className="wz-hint">{d.amenities.length} selected</small>
            </div>
          )}

          {step === ST.rules && (
            <div>
              <div className="wz-label">House rules</div>
              {d.houseRules.map((r, i) => (
                <div key={i} className="wz-row tight" style={{ marginBottom: 8 }}>
                  <input value={r} onChange={e => set({ houseRules: d.houseRules.map((x, k) => k === i ? e.target.value : x) })} />
                  <button type="button" className="wz-btn del" onClick={() => set({ houseRules: d.houseRules.filter((_, k) => k !== i) })} aria-label="Remove rule">✕</button>
                </div>
              ))}
              <button type="button" className="wz-btn" onClick={() => set({ houseRules: [...d.houseRules, ''] })}>+ Add rule</button>

              <div className="wz-label" style={{ marginTop: 22 }}>FAQs <span className="opt">pre-filled — edit as needed</span></div>
              {d.faqs.map((f, i) => (
                <div key={i} className="wz-faq">
                  <input value={f.question} placeholder="Question" onChange={e => set({ faqsTouched: true, faqs: d.faqs.map((x, k) => k === i ? { ...x, question: e.target.value } : x) })} />
                  <textarea rows={2} value={f.answer} placeholder="Answer" onChange={e => set({ faqsTouched: true, faqs: d.faqs.map((x, k) => k === i ? { ...x, answer: e.target.value } : x) })} />
                  <button type="button" className="wz-btn del" onClick={() => set({ faqsTouched: true, faqs: d.faqs.filter((_, k) => k !== i) })}>Remove</button>
                </div>
              ))}
              <button type="button" className="wz-btn" onClick={() => set({ faqsTouched: true, faqs: [...d.faqs, { question: '', answer: '' }] })}>+ Add FAQ</button>
            </div>
          )}

          {step === ST.review && (
            <div className="wz-review">
              <p className="wz-hint">This is how the property card will look on the website:</p>
              <div className="wz-card">
                <div className="img">{d.images[0] && <img src={d.images[0]} alt="" />}<span>{priceText} / night</span></div>
                <div className="body">
                  <h3>{d.title}</h3>
                  <p>{d.location}</p>
                  <div className="tags">{d.rooms.length > 0 && <span>{d.rooms.length === 1 ? '1 room type' : `${d.rooms.length} room types`}</span>}{Number(d.bedrooms) > 0 && <span>{d.bedrooms} rooms</span>}{Number(d.bathrooms) > 0 && <span>{d.bathrooms} bathrooms</span>}</div>
                </div>
              </div>
              <ul className="wz-sum">
                <li><b>Tags:</b> {[Number(d.bedrooms) > 0 && `${d.bedrooms} Rooms`, Number(d.bathrooms) > 0 && `${d.bathrooms} Bathrooms`, d.pool && 'Swimming Pool', guestsText].filter(Boolean).join(' · ')}</li>
                <li><b>Room types:</b> {d.rooms.length ? d.rooms.map(r => r.name.trim()).join(', ') : 'none yet'}</li>
                <li><b>Photos:</b> {d.images.length}</li>
                <li><b>Amenities:</b> {d.amenities.length} · <b>House rules:</b> {d.houseRules.filter(r => r.trim()).length} · <b>FAQs:</b> {d.faqs.filter(f => f.question.trim() && f.answer.trim()).length}</li>
                <li><b>Map:</b> {d.mapQuery ? d.mapQuery : 'not shown'}</li>
                <li><b>Availability:</b> all dates open — block dates after creating</li>
              </ul>
              <div className="wz-pub">
                <label className={d.publish ? 'on' : ''}><input type="radio" checked={d.publish} onChange={() => set({ publish: true })} /><span><b>Publish now</b><small>Visible on the website right after saving</small></span></label>
                <label className={!d.publish ? 'on' : ''}><input type="radio" checked={!d.publish} onChange={() => set({ publish: false })} /><span><b>Keep hidden</b><small>Save it now, show it on the website later</small></span></label>
              </div>
            </div>
          )}
        </div>

        {/* footer */}
        <div className="wz-foot">
          <button type="button" className="wz-btn" onClick={step === 0 ? close : back}>{step === 0 ? 'Cancel' : '← Back'}</button>
          <div style={{ flex: 1 }} />
          {step < STEPS.length - 1
            ? <button type="button" className="wz-btn primary" onClick={next} disabled={busy}>Next →</button>
            : <button type="button" className="wz-btn primary" onClick={create} disabled={busy}>{d.publish ? 'Create & publish' : 'Create (hidden)'}</button>}
        </div>
      </div>
    </div>
  )
}

const CSS = `
.wz-overlay{position:fixed;inset:0;z-index:150;background:rgba(20,20,20,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.wz{background:#fff;border-radius:20px;width:100%;max-width:760px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;box-shadow:0 30px 70px rgba(0,0,0,.3);overflow:hidden;color:#2b2b2b}
.wz-head{display:flex;align-items:flex-start;gap:12px;padding:22px 24px 6px}
.wz-head h2{margin:0;font-size:21px;color:#1f3d2b}
.wz-head p{margin:4px 0 0;font-size:13px;color:#7a6d5a}
.wz-x{margin-left:auto;border:none;background:#f3efe7;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:14px;color:#5c5245}
.wz-steps{display:flex;gap:6px;list-style:none;margin:10px 24px 0;padding:0 0 14px;border-bottom:1px solid #efe8dc;overflow-x:auto;scrollbar-width:none}
.wz-steps li{display:flex;align-items:center;gap:7px;font-size:13px;color:#6b5e4b;white-space:nowrap;padding-right:8px}
.wz-steps li.done{cursor:pointer;color:#1f5f35}
.wz-steps li.on{color:#1f3d2b;font-weight:600}
.wz-steps .n{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;background:#f3efe7;flex-shrink:0}
.wz-steps li.on .n{background:#1f3d2b;color:#fff}
.wz-steps li.done .n{background:#d9f2e0;color:#1f5f35}
.wz-body{padding:20px 24px;overflow-y:auto;flex:1}
.wz-body label,.wz-label{display:block;font-size:13px;font-weight:600;color:#4a4136}
.wz-body label{margin-bottom:14px}
.wz-label{margin-bottom:8px}
.wz-body input:not([type=checkbox]):not([type=radio]):not([type=file]),.wz-body textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px 12px;border:1px solid #e4dccf;border-radius:10px;font:inherit;font-weight:400;font-size:14px;background:#fffdf9;outline:none}
.wz-body input:focus,.wz-body textarea:focus{border-color:#1f3d2b;box-shadow:0 0 0 3px rgba(31,61,43,.12)}
.wz-body .bad{border-color:#dc2626!important}
.wz-body small{display:block;margin-top:5px;font-weight:400;font-size:12px;color:#7a6d5a}
.wz-err{margin-top:5px;font-size:12px;font-weight:500;color:#b91c1c}
.opt{font-weight:400;color:#6b5e4b;font-size:12px}
.wz-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
.wz-grid .full{grid-column:1/-1}
.wz-row{display:flex;gap:12px}
.wz-row>*{flex:1}
.wz-row.tight{gap:8px;align-items:center}
.wz-row.tight input{margin-top:0!important}
.wz-prefix{position:relative}
.wz-prefix span{position:absolute;left:12px;top:50%;transform:translateY(-50%);margin-top:3px;color:#7a6d5a;font-weight:400}
.wz-prefix input{padding-left:26px!important}
.wz-step{display:flex;align-items:center;margin-top:6px;border:1px solid #e4dccf;border-radius:10px;overflow:hidden;background:#fffdf9}
.wz-step button{width:40px;height:40px;border:none;background:#f7f3ec;font-size:18px;cursor:pointer;color:#1f3d2b}
.wz-step input{margin:0!important;border:none!important;border-radius:0!important;text-align:center;box-shadow:none!important}
.wz-types{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.wz-type{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;padding:0 6px;white-space:nowrap;border-radius:10px;border:1.5px solid #e4dccf;background:#fff;font:inherit;font-size:13px;font-weight:500;color:#3b3328;cursor:pointer}
.wz-type:hover{background:#f7f3ec}
.wz-type.on{border-color:#1f3d2b;background:#f3f7f2;color:#1f3d2b;font-weight:600}
.wz-check{display:flex!important;align-items:center;gap:8px;font-weight:500!important}
.wz-check input{width:18px;height:18px;accent-color:#1f3d2b}
.wz-drop{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:34px 16px;border:2px dashed #d6cbb8;border-radius:14px;background:#faf7f2;cursor:pointer;text-align:center}
.wz-drop:hover{border-color:#1f3d2b;background:#f3efe7}
.wz-drop:focus-visible{outline:2px solid #1f3d2b;outline-offset:2px}
.wz-drop b{font-size:15px;color:#1f3d2b}
.wz-drop span{font-size:13px;font-weight:400;color:#7a6d5a}
.wz-drop.busy{opacity:.6;pointer-events:none}
.wz-hint{font-size:13px;color:#7a6d5a;margin:10px 0}
.wz-photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.wz-ph{position:relative;border-radius:10px;overflow:hidden;border:1px solid #ece4d6;background:#f3efe7;aspect-ratio:4/3;cursor:grab}
.wz-ph.drag{opacity:.4}
.wz-ph img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.wz-ph .cover{position:absolute;top:6px;left:6px;background:#1f3d2b;color:#fff;font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px}
.wz-ph .ctl{position:absolute;bottom:6px;left:6px;right:6px;display:flex;justify-content:space-between}
.wz-ph .ctl button{width:26px;height:26px;border-radius:50%;border:none;background:rgba(255,255,255,.92);cursor:pointer;font-size:13px;line-height:1}
.wz-ph .ctl button:disabled{opacity:.35}
.wz-chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1px solid #e4dccf;background:#fff;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;color:#4a4136}
.chip.on{background:#eef3ec;border-color:#9db89f;color:#1f5f35;font-weight:500}
.wz-faq{border:1px solid #efe8dc;border-radius:12px;padding:12px;margin-bottom:10px;background:#fcfaf6}
.wz-faq textarea{margin-bottom:8px}
.wz-room .wz-row.tight{flex-wrap:wrap}
.wz-room .wz-row.tight input{flex:1 1 130px;min-width:0}
.wz-btn{height:40px;padding:0 16px;border-radius:10px;border:1px solid #e4dccf;background:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;color:#3b3328;flex:0 0 auto!important}
.wz-btn:hover:not(:disabled){background:#f7f3ec}
.wz-btn.del{color:#b42318;border-color:#f3d1cc;height:36px;padding:0 12px;font-size:13px}
.wz-btn.primary{background:#1f3d2b;border-color:#1f3d2b;color:#fff;font-weight:600;padding:0 22px}
.wz-btn.primary:hover:not(:disabled){background:#2a5139}
.wz-btn:disabled{opacity:.5;cursor:default}
.wz-foot{display:flex;align-items:center;gap:10px;padding:14px 24px;border-top:1px solid #efe8dc;background:#fcfaf6}
.wz-card{max-width:320px;border-radius:16px;overflow:hidden;border:1px solid #ece4d6;box-shadow:0 4px 14px rgba(0,0,0,.08);margin-bottom:16px}
.wz-card .img{position:relative;height:180px;background:#eee6d8}
.wz-card .img img{width:100%;height:100%;object-fit:cover}
.wz-card .img span{position:absolute;bottom:10px;left:10px;background:rgba(0,0,0,.8);color:#fff;font-size:12px;padding:4px 10px;border-radius:4px}
.wz-card .body{padding:14px}
.wz-card h3{margin:0;font-size:16px}
.wz-card p{margin:4px 0 8px;font-size:13px;color:#6b7280}
.wz-card .tags{display:flex;gap:6px}
.wz-card .tags span{background:#f3f4f6;font-size:12px;padding:3px 8px;border-radius:4px}
.wz-sum{margin:0 0 16px;padding-left:18px;font-size:14px;line-height:1.8;color:#4a4136}
.wz-pub{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wz-pub label{display:flex!important;gap:10px;align-items:flex-start;border:1.5px solid #e4dccf;border-radius:12px;padding:12px;cursor:pointer;margin:0!important}
.wz-pub label.on{border-color:#1f3d2b;background:#f3f7f2}
.wz-pub input{accent-color:#1f3d2b;margin-top:3px}
.wz-pub small{margin-top:2px!important}
@media (max-width:640px){
  .wz-body input:not([type=checkbox]):not([type=radio]),.wz-body textarea{font-size:16px}
  .wz-ph .ctl button{width:32px;height:32px}
  .wz-step button{flex-shrink:0;width:44px}
  .wz-x{width:40px;height:40px}
  .wz-btn.del{height:40px}
  .wz-overlay{padding:0;align-items:stretch}
  .wz{max-height:100vh;height:100%;border-radius:0}
  .wz-head,.wz-body,.wz-foot{padding-left:16px;padding-right:16px}
  .wz-steps{margin:10px 16px 0}
  .wz-steps li:not(.on) .t{display:none}
  .wz-grid,.wz-pub{grid-template-columns:1fr}
  .wz-photos{grid-template-columns:repeat(2,1fr)}
}
`
