'use client'

import { useState } from 'react'
import FloatingHeader from '@/app/components/FloatingHeader'
import { stayNights } from '@/app/components/PropertyGallery'
import HomeRooms from '@/app/components/HomeRooms'
import RestaurantSection from '@/app/components/RestaurantSection'
import { useContent, useSite, useText, useBookingOptions } from '@/lib/useContent'
import Footer from '@/app/components/Footer'
import ScrollToTopButton from '@/app/components/ScrollToTopButton'

export default function GalleryPage() {
  const [checkInDate, setCheckInDate] = useState('')
  const [checkOutDate, setCheckOutDate] = useState('')
  const [numberOfGuests, setNumberOfGuests] = useState('')
  const [numberOfRooms, setNumberOfRooms] = useState('')
  const [roomType, setRoomType] = useState('') // id of the room category the guest wants ('' = any)

  const [stay, setStay] = useState<{ checkIn: string; checkOut: string; guestsMin?: number; room?: string } | null>(null)

  const [error, setError] = useState('')
  const content = useContent()
  const site = useSite()
  const t = useText()
  const { guestOptions, roomOptions, guestLabel, roomLabel } = useBookingOptions()
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setStay(null) // never show stale results next to an error
    const DATE = /^\d{4}-\d{2}-\d{2}$/
    const max = new Date(); max.setFullYear(max.getFullYear() + 2)
    const maxKey = `${max.getFullYear()}-${String(max.getMonth() + 1).padStart(2, '0')}-${String(max.getDate()).padStart(2, '0')}`
    if (!checkInDate && !checkOutDate) return setError(t('search_err_both'))
    if (!checkInDate) return setError(t('search_err_checkin'))
    if (!checkOutDate) return setError(t('search_err_checkout'))
    if (!DATE.test(checkInDate) || !DATE.test(checkOutDate)) return setError(t('search_err_invalid'))
    if (checkInDate < today) return setError(t('search_err_past'))
    if (checkOutDate <= checkInDate) return setError(t('search_err_order'))
    if (checkInDate > maxKey) return setError(t('search_err_far'))
    if (stayNights(checkInDate, checkOutDate).length > 60) return setError(t('search_err_long'))
    setError('')
    const guestsMin = Number(numberOfGuests.match(/\d+/)?.[0]) || undefined
    setStay({ checkIn: checkInDate, checkOut: checkOutDate, guestsMin, room: roomType })
    setTimeout(() => document.getElementById('search-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  // Summary for the search result banner
  const nights = stay ? stayNights(stay.checkIn, stay.checkOut) : []
  const all = content?.properties ?? []
  // a hotel takes any group size by giving more rooms, so only the dates decide availability
  const availableCount = all.filter(p => !nights.some(n => (p.bookedDates ?? []).includes(n))).length
  const fmt = (k: string) => new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  // first hero photo from Admin → Hero, shown on the right of the card
  const photo = (content?.hero?.slides ?? []).find(s => s?.image)?.image || ''
  const roomTypes = (content?.properties?.[0]?.rooms ?? []).filter(r => !r.hidden && r.name?.trim())
  const roomCount = roomTypes.length

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f7f3ec', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif' }}>
      <style dangerouslySetInnerHTML={{ __html: GH_CSS }} />
      <FloatingHeader />

      {/* Hero card: title + search on the left, photo on the right */}
      <section className="gh">
        <div className="gh-card">
          <div className="gh-text">
            <p className="gh-eyebrow gh-up" style={{ animationDelay: '.02s' }}>Rooms & Stays</p>
            <h1 className="gh-up" style={{ animationDelay: '.05s' }}>{t('rooms_title')}</h1>
            <p className="gh-lead gh-up" style={{ animationDelay: '.09s' }}>Tell us when you're coming and we'll show you which rooms are free.</p>
            {roomCount > 0 && (
              <ul className="gh-stats gh-up" style={{ animationDelay: '.13s' }}>
                <li><b>{roomCount}</b><span>Room types</span></li>
                <li><b>24×7</b><span>Front desk</span></li>
                <li><b>Direct</b><span>Best price</span></li>
              </ul>
            )}

            <form onSubmit={handleSubmit} className="gh-form gh-up" style={{ animationDelay: '.16s' }} noValidate>
              <label className="gh-f"><span>{t('form_checkin')} *</span>
                <input id="gallery-check-in" type="date" value={checkInDate} min={today} required
                  onChange={(e) => { setCheckInDate(e.target.value); setError(''); if (checkOutDate && checkOutDate <= e.target.value) setCheckOutDate('') }} /></label>
              <label className="gh-f"><span>{t('form_checkout')} *</span>
                <input id="gallery-check-out" type="date" value={checkOutDate} min={checkInDate || today} required
                  onChange={(e) => { setCheckOutDate(e.target.value); setError('') }} /></label>
              <label className="gh-f"><span>{t('form_guests')}</span>
                <select id="gallery-guests" value={numberOfGuests} onChange={(e) => setNumberOfGuests(e.target.value)}>
                  <option value="">{t('form_guests_placeholder')}</option>
                  {guestOptions.map(g => <option key={g} value={g}>{guestLabel(g)}</option>)}
                </select></label>
              <label className="gh-f"><span>{t('form_rooms')}</span>
                <select id="gallery-rooms" value={numberOfRooms} onChange={(e) => setNumberOfRooms(e.target.value)}>
                  <option value="">{t('form_rooms_placeholder')}</option>
                  {roomOptions.map(g => <option key={g} value={g}>{roomLabel(g)}</option>)}
                </select></label>
              {roomTypes.length > 0 && (
                <label className="gh-f gh-wide"><span>Room Type</span>
                  <select id="gallery-room-type" value={roomType} onChange={(e) => setRoomType(e.target.value)}>
                    <option value="">Any room</option>
                    {roomTypes.map(r => <option key={r.id} value={r.id}>{r.name.trim()}</option>)}
                  </select></label>
              )}
              <button type="submit" className="gh-btn">{t('search_button')}</button>
            </form>
          </div>
          <div className="gh-photo">
            {photo && <img src={photo} alt={site.name} />}
          </div>
          <a href="#search-results" className="gh-chip">↓ See all rooms</a>
        </div>
      </section>

      {/* Main Content - warm cream to match footer */}
      <main className="main-content" style={{ background: '#f7f3ec', paddingTop: '0.5rem' }}>
        {/* Listing */}
        <section style={{
          padding: '2rem 1.5rem',
          background: '#f7f3ec',
          position: 'relative',
          zIndex: 10
        }}>
          <div id="search-results" style={{ scrollMarginTop: 90 }} />
          {error && (
            <div role="alert" style={{ maxWidth: 1400, margin: '0 auto 1rem', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '12px 16px', borderRadius: 12, fontSize: 15 }}>⚠️ {error}</div>
          )}
          {stay && !error && content && (
            <div style={{ maxWidth: 1400, margin: '0 auto 1rem', background: 'white', border: '1px solid #e7dfd2', padding: '14px 18px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 15 }}>
              <span><b>{fmt(stay.checkIn)}</b> → <b>{fmt(stay.checkOut)}</b> · {t(nights.length > 1 ? 'search_nights' : 'search_one_night', { count: nights.length })}</span>
              <span style={{ color: availableCount ? '#15803d' : '#b91c1c', fontWeight: 600 }}>
                {availableCount
                  ? (stay.guestsMin ? t('search_available_guests', { guests: guestLabel(String(stay.guestsMin)).toLowerCase() }) : t('search_available'))
                  : t(stay.guestsMin ? 'search_full_guests' : 'search_full')}
              </span>
              <button type="button" onClick={() => { setStay(null); setCheckInDate(''); setCheckOutDate(''); setRoomType('') }} style={{ marginLeft: 'auto', border: '1px solid #d1d5db', background: 'white', borderRadius: 999, padding: '6px 14px', cursor: 'pointer' }}>{t('search_clear')}</button>
            </div>
          )}
          <HomeRooms view buttonText="View Details" only={stay?.room ?? ''} unavailable={!!stay && !error && availableCount === 0} carry={{ checkIn: stay?.checkIn ?? '', checkOut: stay?.checkOut ?? '', guests: numberOfGuests, rooms: numberOfRooms }} />
          <RestaurantSection />
        </section>
        
        <Footer />
        
        {/* Scroll to Top Button - appears only when footer is visible */}
        <ScrollToTopButton />
      </main>

      {/* Responsive Styles */}
      <style jsx global>{`
        .search-form-container {
          position: absolute;
          bottom: -56px;
          left: 50%;
          transform: translateX(-50%);
          width: 90%;
          max-width: 1280px;
          z-index: 20;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
          padding: 12px 14px;
          margin: 0 auto;
        }

        .search-form {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 14px;
          align-items: end;
        }

        .form-field {
          display: flex;
          flex-direction: column;
          width: 100%;
        }

        .form-label {
          font-size: 0.8125rem;
          font-weight: 600;
          color: #333;
          margin-bottom: 6px;
          display: block;
        }

        .required {
          color: #e74c3c;
        }

        .input-wrapper {
          position: relative;
          width: 100%;
        }

        .form-input {
          width: 100%;
          padding: 10px 36px 10px 12px;
          border: 2px solid #FFB700;
          border-radius: 8px;
          font-size: 0.9375rem;
          outline: none;
          transition: all .18s;
          font-family: inherit;
          box-sizing: border-box;
          background-color: white;
        }

        .form-input:focus {
          border-color: #FFB700;
          box-shadow: 0 0 0 3px rgba(255, 183, 0, 0.1);
        }

        /* keyboard focus ring (the outline is reset above for mouse use) */
        .form-input:focus-visible {
          outline: 2px solid #1f3a2c;
          outline-offset: 2px;
        }

        .date-input {
          color: #333;
        }

        .date-input::-webkit-calendar-picker-indicator {
          opacity: 0;
          position: absolute;
          right: 0;
          width: 100%;
          height: 100%;
          cursor: pointer;
        }

        .input-icon {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          pointer-events: none;
          font-size: 1.1rem;
          color: #666;
        }

        .input-icon.chevron {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .form-select {
          background-color: white;
          cursor: pointer;
          appearance: none;
          padding-right: 40px;
        }

        .search-button {
          padding: 10px 24px;
          background-color: #15803d;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 0.9375rem;
          font-weight: 600;
          cursor: pointer;
          transition: background-color .18s;
          white-space: nowrap;
          height: 44px;
          min-width: 140px;
          padding: 0 32px;
        }

        .search-button:hover {
          background-color: #166534;
        }

        /* Tablet: 2-column form, reduced hero */
        @media (max-width: 900px) {
          .hero-section {
            min-height: 38vh !important;
          }
          .hero-content {
            padding-top: 120px !important;
            padding-bottom: 80px !important;
          }
          .search-form {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          /* the form is several rows tall here: it sits under the heading instead of overlapping it */
          .search-form-container {
            position: relative;
            bottom: auto;
            left: auto;
            transform: none;
            margin: 20px auto 0;
          }
          .hero-content {
            padding-bottom: 28px !important;
          }
          .main-content {
            padding-top: 8px !important;
          }
          .search-button {
            grid-column: 1 / -1;
            width: 100%;
          }
        }

        /* Mobile - stacked form, compact hero */
        @media (max-width: 768px) {
          .hero-section {
            min-height: auto !important;
            padding-bottom: 0 !important;
            overflow: visible !important;
            position: relative !important;
          }

          .hero-content {
            padding-top: 100px !important;
            padding-bottom: 0 !important;
            padding-left: 1.25rem !important;
            padding-right: 1.25rem !important;
            min-height: auto !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: flex-start !important;
            position: relative !important;
          }

          .hero-content > div:first-child {
            margin-bottom: 0 !important;
            padding-bottom: 24px !important;
            width: 100% !important;
          }

          .hero-content h1 {
            font-size: clamp(1.375rem, 5vw, 1.75rem) !important;
            margin-bottom: 0.25rem !important;
          }

          .hero-content p {
            font-size: clamp(0.875rem, 2.5vw, 1rem) !important;
            margin-bottom: 0 !important;
          }

          .hero-bhk-subtitle {
            font-size: clamp(0.7rem, 2vw, 0.85rem) !important;
          }

          .search-form-container {
            position: relative !important;
            bottom: auto !important;
            left: auto !important;
            transform: none !important;
            width: calc(100% - 32px) !important;
            max-width: 100% !important;
            margin: 20px 16px 24px 16px !important;
            border-radius: 12px !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15) !important;
            border: 1px solid rgba(0, 0, 0, 0.08) !important;
            padding: 20px 16px !important;
            padding-bottom: max(20px, env(safe-area-inset-bottom)) !important;
            z-index: 30 !important;
          }

          .search-form {
            display: flex !important;
            flex-direction: column !important;
            gap: 14px !important;
            align-items: stretch !important;
          }

          .form-field {
            width: 100% !important;
          }

          .form-label {
            font-size: 0.8125rem !important;
            font-weight: 600 !important;
            margin-bottom: 6px !important;
            color: #333 !important;
            display: block !important;
          }

          .form-input,
          .form-select {
            width: 100% !important;
            padding: 14px 40px 14px 14px !important;
            font-size: 16px !important;
            box-sizing: border-box !important;
            border: 2px solid #FFB700 !important;
            border-radius: 8px !important;
            min-height: 48px !important;
            background-color: white !important;
            -webkit-appearance: none;
            appearance: none;
          }

          .input-wrapper {
            width: 100% !important;
          }

          .input-icon {
            right: 14px !important;
            font-size: 1.1rem !important;
          }

          .input-icon.chevron {
            font-size: 0.75rem !important;
          }

          .search-button {
            width: 100% !important;
            padding: 16px !important;
            font-size: 1rem !important;
            font-weight: 600 !important;
            margin-top: 2px !important;
            border-radius: 8px !important;
            min-height: 48px !important;
          }

          .main-content {
            padding-top: 0 !important;
          }
        }

        @media (max-width: 480px) {
          .hero-content {
            padding-top: 88px !important;
            padding-bottom: 0 !important;
            padding-left: 1rem !important;
            padding-right: 1rem !important;
          }

          .hero-content > div:first-child {
            padding-bottom: 20px !important;
          }

          .hero-content h1 {
            font-size: clamp(1.25rem, 5vw, 1.5rem) !important;
          }

          .hero-content p {
            font-size: clamp(0.8125rem, 2vw, 0.9375rem) !important;
          }

          .hero-bhk-subtitle {
            font-size: clamp(0.5rem, 1.8vw, 0.7rem) !important;
          }

          .search-form-container {
            width: calc(100% - 24px) !important;
            margin: 16px 12px 20px 12px !important;
            padding: 16px 12px !important;
            padding-bottom: max(16px, env(safe-area-inset-bottom)) !important;
            border-radius: 12px !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15) !important;
            border: 1px solid rgba(0, 0, 0, 0.08) !important;
          }

          .search-form {
            gap: 12px !important;
          }

          .form-label {
            font-size: 0.75rem !important;
            margin-bottom: 4px !important;
          }

          .form-input,
          .form-select {
            padding: 12px 36px 12px 12px !important;
            font-size: 16px !important;
            min-height: 44px !important;
          }

          .input-icon {
            right: 12px !important;
            font-size: 1rem !important;
          }

          .search-button {
            padding: 14px !important;
            font-size: 0.9375rem !important;
            min-height: 44px !important;
          }
        }
      `}</style>
    </div>
  )
}

const GH_CSS = `
.gh{padding:0 0 1.5rem}
.gh *{box-sizing:border-box}
/* the photo covers the whole card; a dark shade on the left keeps the text and form readable */
/* full screen: edge to edge and at least the whole window height; the floating header sits on top */
.gh-card{position:relative;display:grid;grid-template-columns:minmax(0,700px) 1fr;width:100%;margin:0;border-radius:0;overflow:hidden;min-height:100vh;min-height:100svh;background:#1f2a22;isolation:isolate}
.gh-photo{position:absolute;inset:0;z-index:-2;margin:0;border-radius:0;background:#1f2a22}
.gh-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:gh-zoom 16s ease-out both}
.gh-card::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(12,18,14,.88) 0%,rgba(12,18,14,.7) 40%,rgba(12,18,14,.15) 75%,rgba(12,18,14,.05) 100%),linear-gradient(0deg,rgba(0,0,0,.35),transparent 35%)}
@keyframes gh-zoom{from{transform:scale(1.15)}to{transform:scale(1)}}
.gh-up{animation:gh-up .75s cubic-bezier(.2,.8,.2,1) both}
@keyframes gh-up{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
.gh-text{padding:120px clamp(1.6rem,6vw,6rem) 3rem;display:flex;flex-direction:column;justify-content:center;color:#fff}
.gh-eyebrow{margin:0 0 .7rem;color:#e2c79d;font-size:.8rem;font-weight:700;letter-spacing:.24em;text-transform:uppercase}
.gh-text h1{margin:0 0 .8rem;font-size:clamp(2.4rem,4.6vw,3.8rem);line-height:1.05;font-weight:800;color:#fff;text-transform:none;font-family:inherit;text-shadow:0 4px 24px rgba(0,0,0,.35)}
.gh-lead{margin:0 0 1.3rem;font-size:1.08rem;line-height:1.65;color:rgba(255,255,255,.88);max-width:46ch}
.gh-stats{list-style:none;display:flex;gap:1.8rem;padding:0;margin:0 0 1.6rem}
.gh-stats li{display:flex;flex-direction:column}
.gh-stats b{font-size:1.55rem;color:#e2c79d;line-height:1.1}
.gh-stats span{font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.gh-form{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;padding:1.1rem;background:rgba(255,255,255,.96);border-radius:14px;box-shadow:0 20px 50px -20px rgba(0,0,0,.6)}
.gh-f{display:flex;flex-direction:column;gap:.3rem;min-width:0}
.gh-f span{font-size:.78rem;font-weight:700;color:#3b342c}
.gh-f input,.gh-f select{width:100%;min-height:46px;padding:.6rem .8rem;border:1.5px solid #e3dacb;border-radius:10px;background:#fcfbf8;font-weight:400;font-size:16px;font-family:inherit;color:#1a1a1a;outline:none;transition:border-color .2s,box-shadow .2s}
.gh-f input:focus,.gh-f select:focus{border-color:#c9a46e;background:#fff;box-shadow:0 0 0 4px rgba(197,164,126,.18)}
.gh-wide{grid-column:1/-1}
.gh-btn{grid-column:1/-1;min-height:50px;border:0;border-radius:10px;background:#c9a46e;color:#fff;font-weight:700;font-size:1.02rem;font-family:inherit;cursor:pointer;box-shadow:0 8px 20px -8px rgba(176,141,99,.7);transition:background .25s,transform .25s}
.gh-btn:hover{background:#1f3a2c;transform:translateY(-2px)}
.gh-btn:focus-visible{outline:2px solid #1f3a2c;outline-offset:3px}
.gh-chip{position:absolute;right:clamp(22px,5vw,64px);bottom:28px;background:rgba(255,255,255,.92);color:#1f3a2c;font-weight:700;font-size:.9rem;padding:.6rem 1.1rem;border-radius:999px;text-decoration:none;
  box-shadow:0 6px 18px rgba(0,0,0,.25);animation:gh-bob 2.2s ease-in-out infinite;white-space:nowrap}
@keyframes gh-bob{50%{transform:translateY(-5px)}}
@media (max-width:900px){
  .gh{padding:0 0 1rem}
  .gh-text{padding:100px 1.2rem 2rem}
  .gh-card{grid-template-columns:1fr;min-height:0}
  .gh-card::before{background:linear-gradient(180deg,rgba(12,18,14,.55),rgba(12,18,14,.85) 45%,rgba(12,18,14,.92))}
  .gh-chip{display:none}
}
@media (max-width:480px){.gh-form{grid-template-columns:1fr}.gh-stats{gap:1.1rem}}
@media (prefers-reduced-motion:reduce){.gh *{animation:none!important}}
`
