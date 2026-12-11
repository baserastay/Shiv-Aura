'use client'

// Room types of one property on its page (Standard, Deluxe, Super Deluxe…).
//  - one category   → a single wide "Your Room" block (nothing to choose)
//  - two or more    → a card per category; the guest picks one and it is carried into the enquiry form
// They are managed in Admin → Properties → (a property) → "Room types".
import { useState } from 'react'
import type { RoomCategory } from '@/lib/types'
import { perNight } from '@/lib/rooms'

function Photos({ room }: { room: RoomCategory }) {
  const [i, setI] = useState(0)
  const [broken, setBroken] = useState<Record<number, boolean>>({})
  const imgs = room.images.filter((_, k) => !broken[k])
  const n = imgs.length
  const at = n ? Math.min(i, n - 1) : 0
  if (!n) return <div className="rc-photo rc-nophoto" aria-hidden="true">🛏️</div>
  const go = (d: number) => setI((at + d + n) % n)
  return (
    <div className="rc-photo">
      <img src={imgs[at]} alt={`${room.name} – photo ${at + 1} of ${n}`} loading="lazy" decoding="async"
        onError={() => setBroken(b => ({ ...b, [room.images.indexOf(imgs[at])]: true }))} />
      {n > 1 && (
        <>
          <button type="button" className="rc-nav rc-prev" onClick={() => go(-1)} aria-label={`Previous photo of ${room.name}`}>‹</button>
          <button type="button" className="rc-nav rc-next" onClick={() => go(1)} aria-label={`Next photo of ${room.name}`}>›</button>
          <span className="rc-count">{at + 1} / {n}</span>
        </>
      )}
    </div>
  )
}

function Facts({ room }: { room: RoomCategory }) {
  const facts = [['👥', room.guests], ['🛏️', room.bed], ['📐', room.size]].filter(([, v]) => (v ?? '').trim())
  if (!facts.length) return null
  return <ul className="rc-facts">{facts.map(([icon, v]) => <li key={icon}><span aria-hidden="true">{icon}</span>{v}</li>)}</ul>
}

function Amenities({ room, max }: { room: RoomCategory; max: number }) {
  const [all, setAll] = useState(false)
  const items = room.amenities.filter(a => a.trim())
  if (!items.length) return null
  const shown = all ? items : items.slice(0, max)
  return (
    <ul className="rc-amen">
      {shown.map((a, k) => <li key={k}>{a}</li>)}
      {items.length > max && <li className="rc-more"><button type="button" onClick={() => setAll(v => !v)}>{all ? 'Show less' : `+${items.length - max} more`}</button></li>}
    </ul>
  )
}

export default function RoomCategories({ rooms, selectedId, onSelect }: {
  rooms: RoomCategory[]
  selectedId: string
  /** called with the room the guest wants to enquire about */
  onSelect: (id: string) => void
}) {
  if (!rooms.length) return null
  const single = rooms.length === 1

  return (
    <section id="rooms" className={'rc' + (single ? ' rc-single' : '')} aria-labelledby="rc-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="rc-head">
        <h2 id="rc-title">{single ? 'Your Room' : 'Choose Your Room'}</h2>
        {!single && <p>{rooms.length} room types — pick the one that suits your stay</p>}
      </div>
      <div className="rc-list">
        {rooms.map(room => {
          const on = !single && selectedId === room.id
          const price = perNight(room.price)
          return (
            <article key={room.id} className={'rc-card' + (on ? ' on' : '')} data-room={room.id}>
              <Photos room={room} />
              <div className="rc-body">
                <div className="rc-top">
                  <h3>{room.name}</h3>
                  {price && <div className="rc-price">{price.replace(/\s*\/\s*night$/i, '')}<small> / night</small></div>}
                </div>
                <Facts room={room} />
                {room.description.trim() && <p className="rc-desc">{room.description}</p>}
                <Amenities room={room} max={single ? 12 : 6} />
                <button type="button" className="rc-btn" aria-pressed={single ? undefined : on} onClick={() => onSelect(room.id)}>
                  {single ? 'Enquire about this room' : on ? '✓ Selected — continue to enquiry' : 'Select this room'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
const CSS = `
.rc{background:#fff;border-radius:12px;padding:2rem;box-shadow:0 2px 10px rgba(0,0,0,.05);border:1px solid #f0f0f0;margin-bottom:2rem;font-family:${FONT};text-transform:none}
.rc-head{margin-bottom:1.25rem}
.rc-head h2{font-size:1.8rem;color:#333;margin:0;font-weight:600;font-family:${FONT}}
.rc-head p{margin:.35rem 0 0;color:#666;font-size:.95rem}
.rc-list{display:flex;flex-direction:column;gap:1rem}
.rc-card{display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);border:1.5px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#fff;transition:border-color .2s,box-shadow .2s}
.rc-card.on{border-color:#1f3d2b;box-shadow:0 0 0 3px rgba(31,61,43,.12)}
.rc-single .rc-card{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
.rc-photo{position:relative;min-height:200px;background:#f3f4f6}
.rc-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.rc-nophoto{display:flex;align-items:center;justify-content:center;font-size:2.5rem}
.rc-nav{position:absolute;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#111;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.rc-prev{left:8px}.rc-next{right:8px}
.rc-count{position:absolute;bottom:8px;right:8px;background:rgba(0,0,0,.7);color:#fff;font-size:12px;padding:2px 8px;border-radius:999px}
.rc-body{padding:1.1rem 1.25rem;display:flex;flex-direction:column;gap:.7rem;min-width:0}
.rc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:.75rem;flex-wrap:wrap}
.rc-top h3{margin:0;font-size:1.2rem;font-weight:600;color:#1f2937;line-height:1.3;overflow-wrap:anywhere;font-family:${FONT}}
.rc-price{font-size:1.15rem;font-weight:700;color:#1e40af;white-space:nowrap}
.rc-price small{font-size:.8rem;font-weight:500;color:#6b7280}
.rc-facts{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.5rem}
.rc-facts li{display:inline-flex;align-items:center;gap:.4rem;padding:.3rem .7rem;background:#f3f4f6;border-radius:8px;font-size:.85rem;color:#374151}
.rc-desc{margin:0;font-size:.95rem;line-height:1.6;color:#666;white-space:pre-line;overflow-wrap:anywhere}
.rc-amen{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.35rem .9rem;font-size:.875rem;color:#333}
.rc-amen li{position:relative;padding-left:1.1rem}
.rc-amen li::before{content:'✓';position:absolute;left:0;color:#10B981}
.rc-amen li.rc-more{padding-left:0}
.rc-amen li.rc-more::before{content:none}
.rc-amen button{border:0;background:none;padding:0;color:#1e40af;font:inherit;font-weight:600;cursor:pointer;text-decoration:underline}
.rc-btn{margin-top:auto;align-self:flex-start;min-height:44px;padding:0 1.25rem;border-radius:8px;border:1px solid #111;background:transparent;color:#111;font:600 .9rem ${FONT};cursor:pointer;transition:background .2s,color .2s}
.rc-btn:hover{background:#111;color:#fff}
.rc-card.on .rc-btn,.rc-single .rc-btn{background:#1f3d2b;border-color:#1f3d2b;color:#fff}
.rc-btn:focus-visible,.rc-nav:focus-visible,.rc-amen button:focus-visible{outline:2px solid #1f3d2b;outline-offset:2px}
@media (max-width:700px){
  .rc{padding:1.25rem}
  .rc-head h2{font-size:1.5rem}
  .rc-card,.rc-single .rc-card{grid-template-columns:1fr}
  .rc-photo{min-height:0;aspect-ratio:16/10}
  .rc-btn{align-self:stretch}
}
`
