'use client'

// The "Rooms" page: one photo card per room category of the hotel (Standard, Deluxe, Super Deluxe).
// "Check Availability" opens the hotel page with that room already chosen in the enquiry form.
import { useRouter } from 'next/navigation'
import { useContent, useText } from '@/lib/useContent'
import { hotelOf } from '@/lib/hotel'
import { visibleRooms, perNight } from '@/lib/rooms'
import { NO_PHOTO } from '@/app/components/PropertyGallery'

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

export default function HotelRooms({ unavailable = false, carry, only = '' }: {
  /** id of the one room type to show ('' = all) */ only?: string
  /** the searched dates are fully booked */ unavailable?: boolean
  /** search choices (dates, guests, number of rooms) passed on to the enquiry form */ carry?: Record<string, string>
}) {
  const router = useRouter()
  const content = useContent()
  const t = useText()
  const note: React.CSSProperties = { textAlign: 'center', color: '#6b5e4b', padding: '3rem 1rem' }
  if (!content) return <p style={note}>{t('rooms_loading')}</p>
  const hotel = hotelOf(content)
  const all = visibleRooms(hotel)
  const rooms = all.some(r => r.id === only) ? all.filter(r => r.id === only) : all
  if (!hotel || !rooms.length) return <p data-no-hotel style={note}>{t('rooms_empty')}</p>
  const hotelPhotos = Array.from(new Set([hotel.coverImage, ...(hotel.images ?? [])].filter(Boolean)))

  return (
    <div data-hotel={hotel.id} className={'hr-grid' + (rooms.length === 1 ? ' hr-one' : '')}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {rooms.map(room => {
        const photo = room.images.find(Boolean) || hotelPhotos[all.indexOf(room) % (hotelPhotos.length || 1)] || NO_PHOTO
        const price = perNight(room.price)
        const extra = Object.entries(carry ?? {}).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('')
        const open = () => router.push(`/property/${encodeURIComponent(hotel.id)}?room=${encodeURIComponent(room.id)}${extra}#enquiry`)
        return (
          <article key={room.id} data-room={room.id} className={'hr-card' + (unavailable ? ' hr-off' : '')} onClick={open}>
            <div className="hr-photo">
              <img src={photo} alt={room.name} loading="lazy" decoding="async"
                onError={e => { const el = e.currentTarget; if (!el.src.endsWith(NO_PHOTO)) { el.src = NO_PHOTO; el.style.objectFit = 'contain' } }} />
              {price && <span className="hr-price">{price}</span>}
              {unavailable && <span className="hr-badge">{t('rooms_unavailable')}</span>}
            </div>
            <div className="hr-body">
              <h2>{room.name}</h2>
              <button type="button" onClick={e => { e.stopPropagation(); open() }}>{t('rooms_check_button')}</button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

const CSS = `
.hr-grid{display:grid;gap:1.5rem;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));justify-content:center;max-width:1400px;margin:0 auto;width:100%;box-sizing:border-box;font-family:${FONT}}
.hr-one{max-width:460px}
.hr-card{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,.1);border:1px solid rgba(0,0,0,.08);transition:box-shadow .3s,transform .3s;cursor:pointer;display:flex;flex-direction:column;min-width:0}
.hr-card:hover{box-shadow:0 20px 25px rgba(0,0,0,.15);transform:translateY(-4px)}
.hr-off{opacity:.75}
.hr-photo{position:relative;height:250px;background:#f3f4f6}
.hr-photo img{width:100%;height:100%;object-fit:cover;display:block}
.hr-price{position:absolute;left:12px;bottom:12px;background:rgba(0,0,0,.8);color:#fff;font-weight:600;font-size:.95rem;padding:6px 12px;border-radius:6px}
.hr-badge{position:absolute;left:12px;top:12px;background:#b91c1c;color:#fff;font-weight:600;font-size:.8rem;padding:5px 10px;border-radius:6px}
.hr-body{padding:1.25rem;display:flex;flex-direction:column;gap:1rem;flex:1}
.hr-body h2{margin:0;font-size:1.25rem;font-weight:700;color:#111827;line-height:1.3;overflow-wrap:anywhere;font-family:${FONT};text-transform:none}
.hr-body button{margin-top:auto;width:100%;min-height:44px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111;font:500 .95rem ${FONT};cursor:pointer;transition:background .2s,color .2s}
.hr-body button:hover{background:#111;color:#fff}
.hr-body button:focus-visible{outline:2px solid #1f3d2b;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.hr-card{transition:none}.hr-card:hover{transform:none}}
`
