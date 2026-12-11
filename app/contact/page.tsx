'use client'

// Contact page: split hero card (text + quick contact buttons | photo), then the enquiry form with an info panel,
// the map and the cancellation policy. The previous version of this page is kept in app/_contact_old/page.tsx.
// Phones, email, texts and rooms come from Admin; the enquiry is saved to the admin panel AND emailed (same as before).
import { useEffect, useRef, useState } from 'react'
import { saveEnquiry, sendEnquiryEmail, validPhone, todayKey } from '@/lib/saveEnquiry'
import HotelLocation from '@/app/components/HotelLocation'
import FloatingHeader from '@/app/components/FloatingHeader'
import Footer from '@/app/components/Footer'
import ScrollToTopButton from '@/app/components/ScrollToTopButton'
import { useContent, useSite, useText, useBookingOptions, fillNodes } from '@/lib/useContent'
import { hotelOf } from '@/lib/hotel'
import { visibleRooms, roomTitle } from '@/lib/rooms'
import { phoneLinks, usePrimaryContact } from '@/lib/contactInfo'

const EMPTY = { name: '', phone: '', email: '', roomType: '', numberOfGuests: '', numberOfRooms: '', checkInDate: '', checkOutDate: '', message: '' }
type Field = keyof typeof EMPTY
const CHECKED: Field[] = ['name', 'phone', 'email', 'checkInDate', 'checkOutDate']

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`cp-rv ${on ? 'cp-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>
}

export default function ContactPage() {
  const content = useContent()
  const site = useSite()
  const t = useText()
  const { guestOptions, roomOptions, guestLabel, roomLabel } = useBookingOptions()
  const primary = usePrimaryContact()
  const hotel = hotelOf(content)
  const rooms = visibleRooms(hotel)
  const phones = (content?.contact?.phones ?? []).map(phoneLinks).filter(p => p.display)
  const photo = (content?.hero?.slides ?? []).find(s => s?.image)?.image || hotel?.coverImage || ''
  const today = todayKey()

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)
  const formRef = useRef<HTMLDivElement>(null)

  const set = (k: Field, v: string) => {
    setForm(f => ({ ...f, [k]: k === 'phone' ? v.replace(/[^\d+\s-]/g, '').slice(0, 16) : v, ...(k === 'checkInDate' && f.checkOutDate && f.checkOutDate <= v ? { checkOutDate: '' } : {}) }))
    if (errors[k]) setErrors(e => ({ ...e, [k]: '' }))
  }

  const validate = () => {
    const e: Partial<Record<Field, string>> = {}
    if (!form.name.trim()) e.name = t('err_name_contact')
    if (!form.email.trim()) e.email = t('err_email_required')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = t('err_email_invalid')
    if (!form.phone.trim()) e.phone = t('err_phone_required')
    else if (!validPhone(form.phone)) e.phone = t('err_phone_invalid')
    if (!form.checkInDate) e.checkInDate = t('err_checkin_required')
    else if (form.checkInDate < today) e.checkInDate = t('err_checkin_past')
    if (!form.checkOutDate) e.checkOutDate = t('err_checkout_required')
    else if (form.checkInDate && form.checkOutDate <= form.checkInDate) e.checkOutDate = t('err_checkout_order')
    setErrors(e)
    const first = CHECKED.find(k => e[k])
    if (first) { const el = document.getElementById(`cp-${first}`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.focus({ preventScroll: true }) }
    return !first
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (busy.current || !validate()) return
    busy.current = true; setSending(true); setFailed(false)
    const phone = validPhone(form.phone) ?? form.phone.trim()
    const name = form.name.trim(), email = form.email.trim()
    const room = rooms.some(r => r.name.trim() === form.roomType) ? form.roomType : ''
    const title = hotel ? (hotel.cardTitle || hotel.title) : ''
    // stored in the admin panel AND emailed; it counts as sent when either worked
    const [saved, emailed] = await Promise.all([
      saveEnquiry({ source: 'contact', name, phone, email, propertyId: hotel?.id, propertyTitle: title || undefined, roomType: room || undefined, guests: form.numberOfGuests, rooms: form.numberOfRooms, checkIn: form.checkInDate, checkOut: form.checkOutDate, message: form.message }),
      sendEnquiryEmail({ name, email, phone, property: title || site.name, roomCategory: room || 'Not selected', numberOfGuests: form.numberOfGuests, numberOfRooms: form.numberOfRooms || 'Not selected', checkInDate: form.checkInDate, checkOutDate: form.checkOutDate, message: form.message || 'No additional message' }),
    ])
    if (saved || emailed) { setSent(true); setForm(EMPTY); setErrors({}); formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
    else setFailed(true)
    busy.current = false; setSending(false)
  }

  const err = (k: Field) => errors[k] ? <span className="cp-err" role="alert">{errors[k]}</span> : null
  const cls = (k: Field) => 'cp-field' + (errors[k] ? ' cp-bad' : '')

  return (
    <div className="cp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <FloatingHeader />

      {/* ---------- hero card ---------- */}
      <section className="cp-hero">
        <div className="cp-hero-card">
          <div className="cp-hero-text">
            <p className="cp-eyebrow cp-up" style={{ animationDelay: '.03s' }}>Contact Us</p>
            <h1 className="cp-up" style={{ animationDelay: '.09s' }}>We'd love to <span>host you</span></h1>
            <p className="cp-lead cp-up" style={{ animationDelay: '.15s' }}>Want to know if a room is free, or what it costs for your dates? Call or WhatsApp us. Or leave a message below.</p>
            <div className="cp-quick">
              <a className="cp-q cp-up" style={{ animationDelay: '.21s' }} href={`tel:${primary.tel}`}>
                <span><small>Call us</small>{primary.display}</span>
              </a>
              <a className="cp-q cp-wa cp-up" style={{ animationDelay: '.27s' }} href={primary.whatsapp} target="_blank" rel="noopener noreferrer">
                <span><small>WhatsApp</small>Send us a message</span>
              </a>
              {site.email && (
                <a className="cp-q cp-up" style={{ animationDelay: '.33s' }} href={`mailto:${site.email}`}>
                  <span><small>Email</small>{site.email}</span>
                </a>
              )}
            </div>
            <button type="button" className="cp-btn cp-up" style={{ animationDelay: '.39s' }} onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Send an Enquiry ↓</button>
          </div>
          <div className="cp-hero-photo">
            {photo && <img src={photo} alt={site.name} />}
          </div>
          <div className="cp-badge"><b>{site.name}</b><span>{site.tagline}</span></div>
        </div>
      </section>

      {/* ---------- form + info ---------- */}
      <section className="cp-main" ref={formRef} id="contact-form">
        <Reveal className="cp-form-card">
          {sent ? (
            <div className="cp-done">
              <div className="cp-tick" aria-hidden="true">✓</div>
              <h2>{content?.contact?.successTitle || 'Message Sent Successfully!'}</h2>
              <p>{content?.contact?.successMessage || "Thank you for contacting us! We'll get back to you soon."}</p>
              <div className="cp-done-actions">
                <a className="cp-btn" href={primary.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
                <button type="button" className="cp-btn cp-btn-ghost" onClick={() => setSent(false)}>Send another message</button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2>{content?.contact?.formTitle || 'Send Us a Message'}</h2>
              <p className="cp-sub">{content?.contact?.formSubtitle || "We'd love to hear from you"}</p>

              {rooms.length > 0 && (
                <div className="cp-rooms" role="radiogroup" aria-label={t('contact_room_type')}>
                  {rooms.map(r => (
                    <button key={r.id} type="button" role="radio" aria-checked={form.roomType === r.name.trim()}
                      className={form.roomType === r.name.trim() ? 'cp-on' : ''} onClick={() => set('roomType', form.roomType === r.name.trim() ? '' : r.name.trim())}>
                      {roomTitle(r.name)}
                    </button>
                  ))}
                </div>
              )}

              <div className="cp-grid">
                <label className={cls('name')}><span>{t('form_name')} *</span>
                  <input id="cp-name" value={form.name} onChange={e => set('name', e.target.value)} placeholder={t('form_name_placeholder')} autoComplete="name" />{err('name')}</label>
                <label className={cls('phone')}><span>{t('form_phone')} *</span>
                  <input id="cp-phone" type="tel" inputMode="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder={t('form_phone_placeholder')} autoComplete="tel" />{err('phone')}</label>
                <label className={cls('email') + ' cp-wide'}><span>{t('form_email')} *</span>
                  <input id="cp-email" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder={t('form_email_placeholder')} autoComplete="email" />{err('email')}</label>
                <label className={cls('checkInDate')}><span>{t('form_checkin')} *</span>
                  <input id="cp-checkInDate" type="date" min={today} value={form.checkInDate} onChange={e => set('checkInDate', e.target.value)} />{err('checkInDate')}</label>
                <label className={cls('checkOutDate')}><span>{t('form_checkout')} *</span>
                  <input id="cp-checkOutDate" type="date" min={form.checkInDate || today} value={form.checkOutDate} onChange={e => set('checkOutDate', e.target.value)} />{err('checkOutDate')}</label>
                <label className="cp-field"><span>{t('form_guests')}</span>
                  <select value={form.numberOfGuests} onChange={e => set('numberOfGuests', e.target.value)}>
                    <option value="">{t('form_guests_placeholder')}</option>
                    {guestOptions.map(g => <option key={g} value={g}>{guestLabel(g)}</option>)}
                  </select></label>
                <label className="cp-field"><span>{t('form_rooms')}</span>
                  <select value={form.numberOfRooms} onChange={e => set('numberOfRooms', e.target.value)}>
                    <option value="">{t('form_rooms_placeholder')}</option>
                    {roomOptions.map(r => <option key={r} value={r}>{roomLabel(r)}</option>)}
                  </select></label>
                <label className="cp-field cp-wide"><span>{t('form_message')}</span>
                  <textarea rows={4} value={form.message} onChange={e => set('message', e.target.value)} placeholder={t('contact_message_placeholder')} /></label>
              </div>

              {failed && (
                <p className="cp-failed" role="alert">
                  {fillNodes(t('send_failed'), {
                    phone: <a href={`tel:${primary.tel}`}>{primary.display}</a>,
                    whatsapp: <a href={primary.whatsapp} target="_blank" rel="noopener noreferrer">{t('send_failed_whatsapp')}</a>,
                  })}
                </p>
              )}
              <button type="submit" className="cp-btn cp-submit" disabled={sending}>
                {sending ? <><span className="cp-spin" aria-hidden="true" />{t('contact_sending')}</> : <>{content?.contact?.buttonText || 'Send Us a Message'} <span aria-hidden="true">→</span></>}
              </button>
            </form>
          )}
        </Reveal>

        <aside className="cp-side">
          <Reveal className="cp-info" delay={120}>
            <h3>Reach us directly</h3>
            {phones.map(p => (
              <div key={p.display} className="cp-phone">
                <a href={`tel:${p.tel}`}>{p.display}</a>
                {p.whatsapp && <a className="cp-wa-pill" href={p.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
              </div>
            ))}
            {site.email && <a className="cp-line" href={`mailto:${site.email}`}>{site.email}</a>}
            {hotel?.location && <a className="cp-line" href="#location">{hotel.location}</a>}
            {site.instagram && <a className="cp-line" href={site.instagram} target="_blank" rel="noopener noreferrer">Follow us on Instagram</a>}
          </Reveal>
          <Reveal className="cp-policy" delay={240}>
            <h3>{t('policy_title')}</h3>
            <div className="cp-pol"><b>{t('policy_1_title')}</b><p>{t('policy_1_text')}</p></div>
            <div className="cp-pol"><b>{t('policy_2_title')}</b><p>{t('policy_2_text')}</p></div>
            <p className="cp-note">{site.email ? t('policy_notes_text', { email: site.email }) : t('policy_notes_text_no_email')}</p>
          </Reveal>
        </aside>
      </section>

      <HotelLocation />
      <Footer />
      <ScrollToTopButton />
    </div>
  )
}

const CSS = `
.cp{min-height:100vh;background:#f7f3ec;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#2b2b2b}
.cp *{box-sizing:border-box}
.cp h1,.cp h2,.cp h3{text-transform:none;font-family:inherit}
.cp-up{animation:cp-up .45s cubic-bezier(.2,.8,.2,1) both}
@keyframes cp-up{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
.cp-rv{opacity:0;transform:translateY(40px);transition:opacity .54s cubic-bezier(.2,.8,.2,1),transform .54s cubic-bezier(.2,.8,.2,1)}
.cp-rv.cp-in{opacity:1;transform:none}
.cp-eyebrow{margin:0 0 .8rem;color:#a9824c;font-size:.8rem;font-weight:700;letter-spacing:.24em;text-transform:uppercase}
.cp-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:50px;padding:0 1.8rem;border:0;border-radius:10px;background:#c9a46e;color:#fff!important;
  font-weight:700;font-size:1rem;font-family:inherit;text-decoration:none;cursor:pointer;box-shadow:0 8px 20px -8px rgba(176,141,99,.7);transition:background .15s,transform .15s}
.cp-btn:hover{background:#1f3a2c;transform:translateY(-2px)}
.cp-btn:disabled{opacity:.7;cursor:wait;transform:none}
.cp-btn:focus-visible{outline:2px solid #1f3a2c;outline-offset:3px}
.cp-btn-ghost{background:#fff;color:#1f3a2c!important;border:1px solid #d8cdbb;box-shadow:none}
.cp-btn-ghost:hover{background:#f6f1e8}

/* hero */
.cp-hero{padding:0 0 2rem}
/* the photo covers the whole card; a dark shade on the left keeps the text readable */
.cp-hero-card{position:relative;display:grid;grid-template-columns:minmax(0,720px) 1fr;width:100%;margin:0;border-radius:0;overflow:hidden;min-height:100vh;min-height:100svh;background:#1f2a22;isolation:isolate}
.cp-hero-card::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(12,18,14,.88) 0%,rgba(12,18,14,.7) 40%,rgba(12,18,14,.15) 75%,rgba(12,18,14,.05) 100%),linear-gradient(0deg,rgba(0,0,0,.35),transparent 35%)}
.cp-hero-photo{position:absolute;inset:0;z-index:-2;background:#1f2a22}
.cp-hero-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:cp-zoom 11.2s ease-out both}
@keyframes cp-zoom{from{transform:scale(1.15)}to{transform:scale(1)}}
.cp-hero-text{padding:120px clamp(1.6rem,6vw,6rem) 3rem;display:flex;flex-direction:column;justify-content:center;color:#fff}
.cp-hero .cp-eyebrow{color:#e2c79d}
.cp-hero-text h1{margin:0 0 1rem;font-size:clamp(2.2rem,4.2vw,3.4rem);line-height:1.1;font-weight:800;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.35)}
.cp-hero-text h1 span{color:#e2c79d;white-space:nowrap}
.cp-lead{margin:0 0 1.6rem;font-size:1.08rem;line-height:1.7;color:rgba(255,255,255,.88);max-width:46ch}
.cp-quick{display:flex;flex-direction:column;gap:.7rem;margin-bottom:1.6rem;max-width:440px}
.cp-q{display:flex;align-items:center;gap:.9rem;padding:.8rem 1rem;background:rgba(255,255,255,.95);border:1px solid rgba(255,255,255,.6);border-radius:12px;text-decoration:none;color:#1a1a1a;font-weight:700;
  transition:border-color .15s,transform .15s,box-shadow .15s}
.cp-q:hover{border-color:#c9a46e;transform:translateX(6px);box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}
.cp-q i{font-style:normal;font-size:1.3rem;width:44px;height:44px;display:grid;place-items:center;border-radius:10px;background:#f6efe4;flex:none}
.cp-wa i{background:#e5f7ec}
.cp-q span{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere}
.cp-q small{font-size:.72rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#9a8b75}
.cp-hero-text>.cp-btn{align-self:flex-start}
.cp-badge{position:absolute;right:clamp(22px,5vw,64px);bottom:28px;max-width:320px;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);border-radius:12px;padding:.9rem 1.1rem;
  display:flex;flex-direction:column;gap:.15rem;box-shadow:0 8px 24px rgba(0,0,0,.25);animation:cp-up .48s .42s cubic-bezier(.2,.8,.2,1) both}
.cp-badge b{color:#1f3a2c;font-size:1.1rem}
.cp-badge span{color:#6b5e4b;font-size:.9rem}

/* form + side */
.cp-main{display:grid;grid-template-columns:1.6fr 1fr;gap:1.5rem;max-width:1240px;margin:0 auto;padding:1rem 20px 2.5rem;scroll-margin-top:100px;align-items:start}
.cp-form-card{background:#fff;border-radius:18px;box-shadow:0 8px 30px rgba(0,0,0,.06);padding:clamp(1.4rem,3.5vw,2.5rem)}
.cp-form-card h2{margin:0;font-size:clamp(1.6rem,2.6vw,2.1rem);font-weight:800;color:#1f3a2c}
.cp-sub{margin:.35rem 0 1.4rem;color:#7a6d5c}
.cp-rooms{display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1.3rem}
.cp-rooms button{padding:.6rem 1.1rem;border-radius:999px;border:1px solid #ddd2c1;background:#fff;color:#3b342c;font-weight:600;font-size:.92rem;font-family:inherit;cursor:pointer;transition:all .15s}
.cp-rooms button:hover{border-color:#c9a46e}
.cp-rooms button.cp-on{background:#1f3a2c;border-color:#1f3a2c;color:#fff;transform:translateY(-2px)}
.cp-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem 1.1rem}
.cp-wide{grid-column:1/-1}
.cp-field{display:flex;flex-direction:column;gap:.4rem}
.cp-field>span{font-size:.85rem;font-weight:700;color:#3b342c}
.cp-field input,.cp-field select,.cp-field textarea{width:100%;min-height:48px;padding:.7rem .9rem;border:1.5px solid #e3dacb;border-radius:10px;background:#fcfbf8;font-weight:400;font-size:16px;font-family:inherit;color:#1a1a1a;
  outline:none;transition:border-color .12s,box-shadow .12s,background .12s}
.cp-field textarea{resize:vertical;min-height:110px}
.cp-field input:focus,.cp-field select:focus,.cp-field textarea:focus{border-color:#c9a46e;background:#fff;box-shadow:0 0 0 4px rgba(197,164,126,.18)}
.cp-bad input{border-color:#dc2626;background:#fff7f7}
.cp-field>.cp-err{font-size:.82rem;font-weight:600;color:#dc2626}
.cp-failed{margin:1rem 0 0;padding:.8rem 1rem;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:.92rem;line-height:1.5}
.cp-failed a{color:#b91c1c;font-weight:700}
.cp-submit{width:100%;margin-top:1.3rem;min-height:54px;font-size:1.05rem}
.cp-spin{width:18px;height:18px;border:2px solid rgba(255,255,255,.5);border-top-color:#fff;border-radius:50%;animation:cp-rot .48s linear infinite}
@keyframes cp-rot{to{transform:rotate(360deg)}}
.cp-done{text-align:center;padding:2rem 0}
.cp-tick{width:78px;height:78px;margin:0 auto 1.2rem;border-radius:50%;background:#1f3a2c;color:#fff;font-size:2.4rem;display:grid;place-items:center;animation:cp-pop .36s cubic-bezier(.2,1.4,.4,1) both}
@keyframes cp-pop{from{transform:scale(0)}to{transform:scale(1)}}
.cp-done p{color:#6b5e4b;max-width:42ch;margin:.5rem auto 1.5rem}
.cp-done-actions{display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap}

.cp-side{display:flex;flex-direction:column;gap:1.5rem;position:sticky;top:104px}
.cp-info,.cp-policy{background:#fff;border-radius:18px;box-shadow:0 8px 30px rgba(0,0,0,.06);padding:1.6rem}
.cp-info{background:#1f3a2c;color:#fff}
.cp-side h3{margin:0 0 1rem;font-size:1.25rem;font-weight:800}
.cp-info h3{color:#e9d5b5}
.cp-phone{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.7rem 0;border-bottom:1px solid rgba(255,255,255,.12)}
.cp-phone>a:first-child,.cp-line{display:flex;align-items:center;gap:.6rem;min-height:44px;color:#fff;text-decoration:none;font-weight:600;overflow-wrap:anywhere}
.cp-phone>a:first-child:hover,.cp-line:hover{color:#e9d5b5}
.cp-info i{font-style:normal}
.cp-wa-pill{flex:none;min-height:36px;display:inline-flex;align-items:center;background:#25d366;color:#fff;text-decoration:none;font-size:.8rem;font-weight:700;padding:.35rem .75rem;border-radius:999px;transition:transform .12s}
.cp-wa-pill:hover{transform:scale(1.06)}
.cp-line{padding:.7rem 0;border-bottom:1px solid rgba(255,255,255,.12);font-weight:500}
.cp-line:last-child{border-bottom:0}
.cp-policy h3{color:#1f3a2c}
.cp-pol{padding:.8rem 1rem;border-radius:12px;background:#f8f4ec;margin-bottom:.7rem}
.cp-pol b{color:#1f3a2c}
.cp-pol p{margin:.3rem 0 0;font-size:.9rem;color:#5b5145;line-height:1.55}
.cp-note{margin:.4rem 0 0;font-size:.85rem;color:#7a6d5c;line-height:1.6}

@media (max-width:960px){
  .cp-main{grid-template-columns:1fr}
  .cp-side{position:static}
}
@media (max-width:860px){
  .cp-hero{padding:0 0 1.2rem}
  .cp-hero-text{padding:100px 1.2rem 2rem}
  .cp-hero-card{grid-template-columns:1fr;min-height:100svh}
  .cp-hero-card::before{background:linear-gradient(180deg,rgba(12,18,14,.55),rgba(12,18,14,.85) 45%,rgba(12,18,14,.92))}
  .cp-badge{display:none}
  .cp-hero-text>.cp-btn{align-self:stretch}
  .cp-main{padding:.5rem 10px 2rem}
}
@media (max-width:560px){.cp-grid{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.cp *{animation:none!important;transition:none!important}.cp-rv{opacity:1;transform:none}}
`
