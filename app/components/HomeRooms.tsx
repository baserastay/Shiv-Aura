'use client'

// Home page "Our Rooms": one room category per row, photo and text on alternating sides,
// each sliding in from its side as it scrolls into view. Data comes from Admin (rooms of the hotel);
// a room without its own text or photo gets the fallback below.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useContent } from '@/lib/useContent'
import { hotelOf } from '@/lib/hotel'
import { visibleRooms, perNight, roomTitle } from '@/lib/rooms'
import type { RoomCategory } from '@/lib/types'

const FALLBACK = [
  { tag: 'Simple & comfortable', text: 'Clean sheets, hot water all day, Wi-Fi that works and a firm bed. A good pick for a short work trip.' },
  { tag: 'Guests book this most', text: 'A bit more room to spread out, so it suits families and anyone staying a few nights.' },
  { tag: 'Our biggest room', text: 'A large bed, a corner to sit and talk, and the nicer bathroom things. Good for an anniversary, or when parents come to visit.' },
]

/** Full-screen photo viewer: big photo with ‹ › (also arrow keys / swipe) and all photos as thumbnails below */
function Lightbox({ title, photos, start, onClose }: { title: string; photos: string[]; start: number; onClose: () => void }) {
  const [at, setAt] = useState(start)
  const n = photos.length
  const go = (d: number) => setAt(a => (a + d + n) % n)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const touch = useRef<number | null>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    closeBtn.current?.focus()
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { thumbs.current?.querySelector<HTMLElement>(`[data-k="${at}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }) }, [at])
  return (
    <div className="hm-lb" role="dialog" aria-modal="true" aria-label={`${title} photos`} onClick={onClose}>
      <div className="hm-lb-top" onClick={e => e.stopPropagation()}>
        <p><strong>{title}</strong><span>{at + 1} / {n}</span></p>
        <button type="button" ref={closeBtn} className="hm-lb-x" onClick={onClose} aria-label="Close photos">✕</button>
      </div>
      <div className="hm-lb-stage" onClick={e => e.stopPropagation()}
        onTouchStart={e => { touch.current = e.touches[0].clientX }}
        onTouchEnd={e => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); touch.current = null }}>
        <img key={photos[at]} src={photos[at]} alt={`${title} – photo ${at + 1} of ${n}`} />
        {n > 1 && <>
          <button type="button" className="hm-lb-nav hm-lb-prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <button type="button" className="hm-lb-nav hm-lb-next" onClick={() => go(1)} aria-label="Next photo">›</button>
        </>}
      </div>
      {n > 1 && (
        <div className="hm-lb-thumbs" ref={thumbs} onClick={e => e.stopPropagation()}>
          {photos.map((p, k) => (
            <button key={p + k} type="button" data-k={k} className={k === at ? 'hm-on' : ''} onClick={() => setAt(k)} aria-label={`Show photo ${k + 1}`}>
              <img src={p} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Row({ room, i, photos, gallery, onBook, unavailable, label }: { room: RoomCategory; i: number; photos: string[]; gallery: string[]; onBook: () => void; unavailable?: boolean; label: string }) {
  const ref = useRef<HTMLElement>(null)
  const [seen, setSeen] = useState(false)
  const [at, setAt] = useState(0)
  const [view, setView] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const fb = FALLBACK[i % FALLBACK.length]

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!seen || paused || view !== null || photos.length < 2) return
    const id = setInterval(() => setAt(a => (a + 1) % photos.length), 4000 + i * 600)
    return () => clearInterval(id)
  }, [seen, paused, view, photos.length, i])

  const price = perNight(room.price)
  const facts = [['Sleeps', room.guests], ['Bed', room.bed], ['Size', room.size]].filter(([, v]) => (v ?? '').trim())
  const amen = room.amenities.filter(a => a.trim()).slice(0, 6)

  return (
    <article ref={ref} className={'hm-row' + (i % 2 ? ' hm-flip' : '') + (seen ? ' hm-in' : '')}>
      <div className="hm-media" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        {photos.map((p, k) => <img key={p + k} src={p} alt={`${room.name} – photo ${k + 1}`} className={k === at ? 'hm-on' : ''} loading="lazy" decoding="async" />)}
        {photos.length > 0 && <button type="button" className="hm-open" onClick={() => setView(Math.max(0, gallery.indexOf(photos[at])))} aria-label={`See all ${gallery.length} photos of ${roomTitle(room.name)}`} />}
        {photos.length > 1 && <>
          <button type="button" className="hm-arrow hm-prev" onClick={() => { setPaused(true); setAt(a => (a - 1 + photos.length) % photos.length) }} aria-label="Previous photo">‹</button>
          <button type="button" className="hm-arrow hm-next" onClick={() => { setPaused(true); setAt(a => (a + 1) % photos.length) }} aria-label="Next photo">›</button>
        </>}
        {gallery.length > 0 && <button type="button" className="hm-all" onClick={() => setView(Math.max(0, gallery.indexOf(photos[at])))}><span aria-hidden="true">▦</span> View all {gallery.length} photos</button>}
        <span className="hm-num">0{i + 1}</span>
        {unavailable && <span className="hm-full">Fully booked for these dates</span>}
        {photos.length > 1 && <div className="hm-dots">{photos.map((_, k) => <button key={k} type="button" aria-label={`Photo ${k + 1}`} className={k === at ? 'hm-on' : ''} onClick={() => setAt(k)} />)}</div>}
      </div>
      {view !== null && createPortal(<Lightbox title={roomTitle(room.name)} photos={gallery} start={view} onClose={() => setView(null)} />, document.body)}
      <div className="hm-text">
        <p className="hm-tag">{fb.tag}</p>
        <h3>{roomTitle(room.name)}</h3>
        <span className="hm-line" />
        <p className="hm-desc">{room.description?.trim() || fb.text}</p>
        {facts.length > 0 && <ul className="hm-facts">{facts.map(([icon, v]) => <li key={icon}><small>{icon}</small>{v}</li>)}</ul>}
        {amen.length > 0 && <ul className="hm-amen">{amen.map(a => <li key={a}>{a}</li>)}</ul>}
        <div className="hm-foot">
          {price ? <p className="hm-price"><small>From</small>{price}</p> : <p className="hm-price"><small>Price</small>On request</p>}
          <button type="button" onClick={onBook}>{label} <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </article>
  )
}

export default function HomeRooms({ unavailable = false, carry, view = false, only = '', buttonText }: {
  /** wording of the room button (default: "View Property" with view, else "Check Availability") */ buttonText?: string
  /** id of the one room type to show ('' = all) */ only?: string
  /** the button opens the room's page at the top ("View Property") instead of at the booking form */ view?: boolean
  /** the searched dates are fully booked */ unavailable?: boolean
  /** search choices (dates, guests, number of rooms) passed on to the enquiry form */ carry?: Record<string, string>
} = {}) {
  const router = useRouter()
  const content = useContent()
  const hotel = hotelOf(content)
  const all = visibleRooms(hotel)
  const rooms = all.some(r => r.id === only) ? all.filter(r => r.id === only) : all
  if (!content) return <p className="hm-note">Loading rooms…</p>
  if (!hotel || !rooms.length) return null
  const extra = Object.entries(carry ?? {}).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('')
  const hotelPhotos = Array.from(new Set([hotel.coverImage, ...(hotel.images ?? [])].filter(Boolean))) as string[]

  return (
    <div className="hm">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {rooms.map((r, i) => {
        const own = r.images.filter(Boolean)
        // no photos of its own yet: three of the hotel's photos, different for each room
        const photos = own.length ? own : hotelPhotos.length ? [0, 1, 2].map(k => hotelPhotos[(i * 3 + k) % hotelPhotos.length]).filter((p, k, a) => a.indexOf(p) === k) : []
        return <Row key={r.id} room={r} i={all.indexOf(r)} photos={photos} gallery={own.length ? own : Array.from(new Set([...photos, ...hotelPhotos]))} onBook={() => router.push(`/property/${encodeURIComponent(hotel.id)}?room=${encodeURIComponent(r.id)}${extra}${view ? '' : '#enquiry'}`)} unavailable={unavailable} label={buttonText ?? (view ? 'View Property' : 'Check Availability')} />
      })}
    </div>
  )
}

const CSS = `
.hm{display:flex;flex-direction:column;gap:clamp(3rem,7vw,6rem);max-width:1180px;margin:0 auto;padding:1rem 0 2rem;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;overflow-x:clip}
.hm-note{text-align:center;color:#6b5e4b;padding:3rem 1rem}
.hm-row{display:grid;grid-template-columns:1.15fr 1fr;gap:clamp(1.5rem,4vw,3.5rem);align-items:center}
.hm-flip .hm-media{order:2}

/* photo slides in from its side, text from the other side */
.hm-media{position:relative;aspect-ratio:4/3;border-radius:18px;overflow:hidden;background:#e8e1d6;box-shadow:0 24px 50px -24px rgba(31,61,43,.45);
  opacity:0;transform:translateX(-80px) scale(.96);transition:opacity .6s cubic-bezier(.2,.8,.2,1),transform .6s cubic-bezier(.2,.8,.2,1)}
.hm-flip .hm-media{transform:translateX(80px) scale(.96)}
.hm-text{opacity:0;transform:translateX(80px);transition:opacity .6s cubic-bezier(.2,.8,.2,1) .12s,transform .6s cubic-bezier(.2,.8,.2,1) .12s}
.hm-flip .hm-text{transform:translateX(-80px)}
.hm-in .hm-media,.hm-in .hm-text{opacity:1;transform:none}

.hm-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.08);transition:opacity .66s ease,transform 4.2s ease-out}
.hm-media img.hm-on{opacity:1;transform:scale(1)}
.hm-row:hover .hm-media img.hm-on{transform:scale(1.05);transition:opacity .66s ease,transform .72s ease}
.hm-num{position:absolute;top:14px;left:18px;font:800 3.2rem/1 Georgia,serif;color:#fff;text-shadow:0 4px 20px rgba(0,0,0,.45)}
.hm-full{position:absolute;top:16px;right:16px;background:#b91c1c;color:#fff;font-size:.82rem;font-weight:700;padding:.4rem .8rem;border-radius:8px}
.hm-open{position:absolute;inset:0;z-index:1;border:0;padding:0;background:transparent;cursor:zoom-in}
.hm-arrow{position:absolute;top:50%;z-index:2;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#1f2a22;font-size:26px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:0;transition:opacity .2s,background .15s,transform .15s}
.hm-prev{left:14px}.hm-next{right:14px}
.hm-media:hover .hm-arrow,.hm-arrow:focus-visible{opacity:1}
.hm-arrow:hover{background:#fff;transform:translateY(-50%) scale(1.08)}
.hm-all{position:absolute;top:16px;right:16px;z-index:2;border:0;border-radius:999px;background:rgba(15,20,17,.72);color:#fff;font:600 .85rem -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;padding:.5rem .95rem;cursor:pointer;backdrop-filter:blur(6px);display:flex;gap:.4rem;align-items:center;transition:background .15s}
.hm-all:hover{background:rgba(15,20,17,.9)}
.hm-arrow:focus-visible,.hm-all:focus-visible{outline:2px solid #e2c79d;outline-offset:2px}
@media (hover:none){.hm-arrow{opacity:1;width:38px;height:38px;font-size:22px}}
.hm-lb{position:fixed;inset:0;z-index:2147483000;background:rgba(10,13,11,.95);display:flex;flex-direction:column;animation:hmLb .2s ease;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
@keyframes hmLb{from{opacity:0}to{opacity:1}}
.hm-lb-top{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;color:#fff}
.hm-lb-top p{margin:0;display:flex;gap:1rem;align-items:baseline}
.hm-lb-top strong{font-size:1.1rem}
.hm-lb-top span{color:rgba(255,255,255,.65);font-size:.9rem}
.hm-lb-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:18px;cursor:pointer}
.hm-lb-x:hover{background:rgba(255,255,255,.25)}
.hm-lb-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 72px}
.hm-lb-stage img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px;animation:hmLb .25s ease}
.hm-lb-nav{position:absolute;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:32px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s}
.hm-lb-nav:hover{background:rgba(255,255,255,.3)}
.hm-lb-prev{left:12px}.hm-lb-next{right:12px}
.hm-lb-thumbs{display:flex;gap:8px;overflow-x:auto;padding:14px 20px 18px;justify-content:safe center;scrollbar-width:thin}
.hm-lb-thumbs button{flex:none;width:96px;height:66px;border-radius:8px;overflow:hidden;border:2px solid transparent;padding:0;cursor:pointer;opacity:.55;background:#222;transition:opacity .15s,border-color .15s}
.hm-lb-thumbs button:hover{opacity:.9}
.hm-lb-thumbs button.hm-on{opacity:1;border-color:#e2c79d}
.hm-lb-thumbs img{width:100%;height:100%;object-fit:cover;display:block}
.hm-lb button:focus-visible{outline:2px solid #e2c79d;outline-offset:2px}
@media (max-width:640px){.hm-lb-stage{padding:0 8px}.hm-lb-nav{width:40px;height:40px;font-size:24px;background:rgba(0,0,0,.45)}.hm-lb-thumbs button{width:70px;height:50px}}
.hm-dots{z-index:2;position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;gap:7px;background:rgba(0,0,0,.3);padding:6px 10px;border-radius:999px}
.hm-dots button{width:8px;height:8px;border:0;padding:0;border-radius:999px;background:rgba(255,255,255,.6);cursor:pointer;transition:width .21s,background .18s}
.hm-dots button.hm-on{width:22px;background:#fff}

.hm-text>*{opacity:0;transform:translateY(14px);transition:opacity .42s ease,transform .42s ease}
.hm-in .hm-text>*{opacity:1;transform:none}
.hm-in .hm-text>*:nth-child(1){transition-delay:.27s}.hm-in .hm-text>*:nth-child(2){transition-delay:.33s}.hm-in .hm-text>*:nth-child(3){transition-delay:.39s}
.hm-in .hm-text>*:nth-child(4){transition-delay:.45s}.hm-in .hm-text>*:nth-child(5){transition-delay:.51s}.hm-in .hm-text>*:nth-child(6){transition-delay:.57s}.hm-in .hm-text>*:nth-child(7){transition-delay:.63s}
.hm-tag{margin:0 0 .5rem;color:#a9824c;font-size:.8rem;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
.hm .hm-row .hm-text h3{margin:0;font-size:clamp(1.9rem,3.2vw,2.7rem)!important;font-weight:800;color:#1f3a2c;line-height:1.1;text-transform:none;font-family:inherit}
.hm-line{display:block;width:0;height:3px;border-radius:3px;background:#c9a46e;margin:1rem 0 1.1rem;transition:width .54s ease .48s!important}
.hm-in .hm-line{width:70px}
.hm-desc{margin:0 0 1.2rem;color:#5b5145;font-size:1.05rem;line-height:1.7}
.hm-facts{list-style:none;display:flex;flex-wrap:wrap;gap:.5rem;padding:0;margin:0 0 1rem}
.hm-facts li{display:flex;align-items:center;gap:.4rem;background:#fff;border:1px solid #e7ddcd;border-radius:999px;padding:.4rem .85rem;font-size:.9rem;font-weight:600;color:#3b342c}
.hm-amen{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:.35rem 1rem;padding:0;margin:0 0 1.5rem;font-size:.92rem;color:#5b5145}
.hm-foot{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-top:1.2rem;border-top:1px solid #e3d8c6}
.hm-price{margin:0;font-size:1.5rem;font-weight:800;color:#1f3a2c}
.hm-price small{display:block;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#9a8b75;margin-bottom:.15rem}
.hm-foot button{display:inline-flex;align-items:center;gap:.5rem;min-height:48px;padding:0 1.6rem;border:0;border-radius:10px;background:#c9a46e;color:#fff;
  font-weight:700;font-size:1rem;font-family:inherit;cursor:pointer;box-shadow:0 8px 20px -8px rgba(176,141,99,.7);transition:background .15s,transform .15s}
.hm-foot button:hover{background:#1f3a2c;transform:translateY(-2px)}
.hm-foot button span{transition:transform .15s}
.hm-foot button:hover span{transform:translateX(4px)}
.hm-foot button:focus-visible{outline:2px solid #1f3a2c;outline-offset:3px}

@media (max-width:860px){
  .hm-row{grid-template-columns:1fr;gap:1.3rem}
  .hm-flip .hm-media{order:0}
  .hm-media,.hm-flip .hm-media{transform:translateX(-40px) scale(.97)}
  .hm-flip .hm-media{transform:translateX(40px) scale(.97)}
  .hm-text,.hm-flip .hm-text{transform:translateY(30px)}
  .hm-amen{grid-template-columns:1fr}
  .hm-foot button{flex:1;justify-content:center}
}
@media (prefers-reduced-motion:reduce){
  .hm *{transition:none!important}
  .hm-media,.hm-text,.hm-text>*{opacity:1!important;transform:none!important}
  .hm-line{width:70px}
}
`
