'use client'

// "Find us": the hotel's address and Google map. Shown once, on the Contact Us page
// (room pages no longer repeat it). Address and map place are set in Admin → Hotel → Hotel details.
import { useContent, useSite, useText } from '@/lib/useContent'
import { hotelOf } from '@/lib/hotel'

export default function HotelLocation() {
  const hotel = hotelOf(useContent())
  const site = useSite()
  const t = useText()
  const address = (hotel?.location ?? '').trim()
  const place = (hotel?.mapQuery ?? '').trim() || address
  if (!place) return null
  const q = encodeURIComponent(place)
  const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
  return (
    <section id="location" aria-labelledby="loc-title" style={{ padding: 'clamp(2rem, 6vw, 4rem) 1rem', background: '#f7f3ec', fontFamily: font, scrollMarginTop: 90 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 4px 6px rgba(0,0,0,.08)' }}>
        <div style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <h2 id="loc-title" style={{ margin: 0, fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', fontWeight: 700, color: '#1f3a2c', fontFamily: font, textTransform: 'none' }}>{t('loc_title', { name: site.name })}</h2>
            {address && <p style={{ margin: '.5rem 0 0', color: '#4b5563', fontSize: '1rem', overflowWrap: 'anywhere' }}>📍 {address}</p>}
          </div>
          <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 1.25rem', borderRadius: 8, background: '#1f3a2c', color: '#fff', fontWeight: 600, textDecoration: 'none', fontSize: '.95rem' }}>{t('loc_open_maps')}</a>
        </div>
        <iframe title={`Map showing ${site.name}`} src={`https://www.google.com/maps?q=${q}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
          style={{ display: 'block', width: '100%', height: 'clamp(260px, 45vw, 420px)', border: 0 }} />
      </div>
    </section>
  )
}
