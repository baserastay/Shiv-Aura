'use client'

// "In-house kitchen / restaurant" block under the rooms on the Rooms page.
// Everything (heading, text, timings, highlights, photos, on/off) is set in Admin → Site & Brand.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import { useContent, useSite, useText } from '@/lib/useContent'

const DEFAULT_PHOTOS = ['/Images/restaurant/dining-1.jpg', '/Images/restaurant/bbq-1.jpg', '/Images/restaurant/kitchen-1.jpg', '/Images/restaurant/drinks-1.jpg', '/Images/restaurant/kitchen-2.jpg']

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

export default function RestaurantSection() {
  const loaded = !!useContent()
  const r = useSite().restaurant
  const t = useText()
  const [i, setI] = useState(0)
  const [broken, setBroken] = useState<Record<string, boolean>>({})
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const bodyRef = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  // menu dialog: Esc closes, the page behind does not scroll, focus returns to the button
  useEffect(() => {
    if (!open) { setQ(''); setActive(0); return }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    closeBtn.current?.focus()
    const back = opener.current
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); back?.focus() }
  }, [open])
  if (!loaded || !r.show) return null
  const menu = r.menu.map(c => ({ ...c, items: c.items.filter(x => x.name.trim()) })).filter(c => c.items.length)
  const needle = q.trim().toLowerCase()
  const shown = needle
    ? menu.map(c => ({ ...c, items: c.items.filter(x => (x.name + ' ' + (x.note || '')).toLowerCase().includes(needle)) })).filter(c => c.items.length)
    : menu
  const dishCount = menu.reduce((s, c) => s + c.items.length, 0)
  const jump = (k: number) => {
    setActive(k)
    const el = bodyRef.current?.querySelector<HTMLElement>(`[data-cat="${k}"]`)
    if (el && bodyRef.current) bodyRef.current.scrollTo({ top: el.offsetTop - bodyRef.current.offsetTop - 8, behavior: 'smooth' })
  }
  const onScroll = () => {
    const box = bodyRef.current
    if (!box || needle) return
    const secs = Array.from(box.querySelectorAll<HTMLElement>('[data-cat]'))
    let cur = 0
    for (const s of secs) if (s.offsetTop - box.offsetTop - 40 <= box.scrollTop) cur = Number(s.dataset.cat)
    setActive(cur)
  }
  // no photos set in Admin yet: show the default dining photos
  const imgs = (r.images.length ? r.images : DEFAULT_PHOTOS).filter(src => !broken[src])
  const n = imgs.length
  const at = n ? Math.min(i, n - 1) : 0

  return (
    <section id="restaurant" className="rs" aria-labelledby="rs-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="rs-photo">
        {n ? (
          <>
            <img src={imgs[at]} alt={`${r.title} – photo ${at + 1} of ${n}`} loading="lazy" decoding="async" onError={() => setBroken(b => ({ ...b, [imgs[at]]: true }))} />
            {n > 1 && (
              <>
                <button type="button" className="rs-nav rs-prev" onClick={() => setI((at - 1 + n) % n)} aria-label="Previous photo">‹</button>
                <button type="button" className="rs-nav rs-next" onClick={() => setI((at + 1) % n)} aria-label="Next photo">›</button>
                <span className="rs-count">{at + 1} / {n}</span>
              </>
            )}
          </>
        ) : <div className="rs-nophoto" aria-hidden="true">🍽️</div>}
      </div>
      <div className="rs-body">
        <p className="rs-kicker">{t('rest_kicker')}</p>
        <h2 id="rs-title">{r.title}</h2>
        {r.timings && <p className="rs-time"><span aria-hidden="true">🕒</span> {r.timings}</p>}
        {r.text && <p className="rs-text">{r.text}</p>}
        {r.highlights.length > 0 && <ul>{r.highlights.map((h, k) => <li key={k}>{h}</li>)}</ul>}
        {menu.length > 0
          ? <button type="button" ref={opener} className="rs-btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t('rest_menu_button')}</button>
          : <Link href="/contact" className="rs-btn">{t('rest_ask_button')}</Link>}
      </div>
      {open && createPortal(
        <div className="rs-overlay" onClick={() => setOpen(false)}>
          <div className="rs-menu" role="dialog" aria-modal="true" aria-labelledby="rs-menu-title" onClick={e => e.stopPropagation()}>
            <div className="rs-menu-head">
              <div>
                <p className="rs-menu-kicker">{r.title}</p>
                <h3 id="rs-menu-title">{t('rest_menu_title')}</h3>
                <p className="rs-menu-meta">
                  {r.timings && <span><span aria-hidden="true">🕒</span> {r.timings}</span>}
                  <span>{dishCount} dishes · {menu.length} {menu.length === 1 ? 'category' : 'categories'}</span>
                </p>
              </div>
              <button type="button" ref={closeBtn} className="rs-close" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
            </div>
            <div className="rs-tools">
              <label className="rs-search">
                <span aria-hidden="true">🔍</span>
                <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search dishes…" aria-label="Search dishes" />
              </label>
              {!needle && menu.length > 1 && (
                <div className="rs-chips" role="tablist" aria-label="Menu categories">
                  {menu.map((c, k) => (
                    <button key={k} type="button" role="tab" aria-selected={active === k} className={'rs-chip' + (active === k ? ' on' : '')} onClick={() => jump(k)}>
                      {c.name || 'Menu'} <em>{c.items.length}</em>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="rs-menu-body" ref={bodyRef} onScroll={onScroll}>
              {shown.length === 0 && <p className="rs-empty">No dishes match “{q}”.</p>}
              {shown.map((c, k) => (
                <section key={k} data-menu-category data-cat={needle ? undefined : k}>
                  {c.name && <h4>{c.name}</h4>}
                  <ul>
                    {c.items.map((it, j) => (
                      <li key={j} data-menu-item>
                        <span className="rs-dish"><strong>{it.name}</strong>{it.note && <small>{it.note}</small>}</span>
                        <span className="rs-dots" aria-hidden="true" />
                        {it.price && <span className="rs-price">{it.price}</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {r.menuNote && <p className="rs-note">{r.menuNote}</p>}
            </div>
            <div className="rs-menu-foot">
              <Link href="/contact" className="rs-btn">{t('rest_ask_button')}</Link>
            </div>
          </div>
        </div>
      , document.body)}
    </section>
  )
}

const CSS = `
.rs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);max-width:1400px;margin:2.5rem auto 0;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,.1);border:1px solid rgba(0,0,0,.08);font-family:${FONT};scroll-margin-top:90px}
.rs-photo{position:relative;min-height:320px;background:#1f3a2c}
.rs-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.rs-nophoto{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:4.5rem;background:linear-gradient(135deg,#1f3a2c,#2c5440)}
.rs-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#111;font-size:22px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.rs-prev{left:10px}.rs-next{right:10px}
.rs-count{position:absolute;bottom:10px;right:10px;background:rgba(0,0,0,.7);color:#fff;font-size:12px;padding:2px 8px;border-radius:999px}
.rs-body{padding:clamp(1.5rem,4vw,2.75rem);display:flex;flex-direction:column;gap:.85rem;min-width:0;justify-content:center}
.rs-kicker{margin:0;font-size:.8rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a16207}
.rs-body h2{margin:0;font-size:clamp(1.5rem,3.2vw,2.1rem);font-weight:700;color:#1f3a2c;line-height:1.2;overflow-wrap:anywhere;font-family:${FONT};text-transform:none}
.rs-time{margin:0;font-weight:600;color:#374151;font-size:.95rem}
.rs-text{margin:0;color:#4b5563;line-height:1.7;white-space:pre-line;overflow-wrap:anywhere}
.rs-body ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.45rem;color:#1f2937}
.rs-body li{position:relative;padding-left:1.5rem;overflow-wrap:anywhere}
.rs-body li::before{content:'✓';position:absolute;left:0;color:#15803d;font-weight:700}
.rs-btn{align-self:flex-start;margin-top:.5rem;display:inline-flex;align-items:center;min-height:44px;padding:0 1.5rem;border-radius:8px;border:0;cursor:pointer;background:#1f3a2c;color:#fff;font:600 .95rem ${FONT};text-decoration:none}
.rs-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,18,.65);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;animation:rsFade .2s ease}
.rs-menu{background:#fffdf8;border-radius:20px;width:min(760px,100%);height:min(88vh,860px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.4);font-family:${FONT};animation:rsUp .28s cubic-bezier(.2,.8,.2,1)}
@keyframes rsFade{from{opacity:0}to{opacity:1}}
@keyframes rsUp{from{opacity:0;transform:translateY(24px) scale(.98)}to{opacity:1;transform:none}}
.rs-menu-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:1.4rem 1.5rem 1.2rem;background:linear-gradient(135deg,#1f3a2c,#2c5440);color:#fff}
.rs-menu-kicker{margin:0 0 .2rem;font-size:.72rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f3d48a}
.rs-menu-head h3{margin:0;font-size:1.65rem;font-weight:700;color:#fff;font-family:${FONT};text-transform:none}
.rs-menu-meta{margin:.45rem 0 0;display:flex;flex-wrap:wrap;gap:.4rem 1rem;font-size:.85rem;opacity:.9}
.rs-close{flex:none;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:18px;cursor:pointer;transition:background .15s}
.rs-close:hover{background:rgba(255,255,255,.3)}
.rs-close:focus-visible{outline:2px solid #fff;outline-offset:2px}
.rs-tools{padding:.9rem 1.5rem .7rem;border-bottom:1px solid #eadfcb;background:#fffdf8;display:flex;flex-direction:column;gap:.7rem}
.rs-search{display:flex;align-items:center;gap:.5rem;background:#fff;border:1px solid #e3d8c3;border-radius:999px;padding:0 1rem;min-height:42px}
.rs-search:focus-within{border-color:#a16207;box-shadow:0 0 0 3px rgba(161,98,7,.15)}
.rs-search input{flex:1;border:0;outline:0;background:transparent;font:400 .95rem ${FONT};color:#1f2937;min-width:0}
.rs-chips{display:flex;gap:.5rem;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.rs-chips::-webkit-scrollbar{display:none}
.rs-chip{flex:none;display:inline-flex;align-items:center;gap:.4rem;border:1px solid #e3d8c3;background:#fff;color:#374151;border-radius:999px;padding:.4rem .9rem;font:600 .85rem ${FONT};cursor:pointer;transition:all .15s}
.rs-chip em{font-style:normal;font-size:.72rem;background:#f3ead9;color:#7c5a17;border-radius:999px;padding:0 .45rem}
.rs-chip:hover{border-color:#1f3a2c}
.rs-chip.on{background:#1f3a2c;border-color:#1f3a2c;color:#fff}
.rs-chip.on em{background:rgba(255,255,255,.2);color:#fff}
.rs-chip:focus-visible{outline:2px solid #a16207;outline-offset:2px}
.rs-menu-body{flex:1;padding:1.1rem 1.5rem 1.5rem;overflow-y:auto;overscroll-behavior:contain;position:relative}
.rs-menu-body section+section{margin-top:1.75rem}
.rs-menu-body h4{margin:0 0 .5rem;font-size:.8rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a16207;border-bottom:2px solid #eadfcb;padding-bottom:.45rem;font-family:${FONT}}
.rs-menu-body ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.rs-menu-body li{display:flex;align-items:baseline;gap:.6rem;padding:.7rem .5rem;margin:0 -.5rem;border-radius:10px;color:#1f2937;transition:background .15s}
.rs-menu-body li:hover{background:#f7f0e2}
.rs-menu-body li+li{border-top:1px dashed #efe6d4}
.rs-menu-body li::before{content:none}
.rs-dish{min-width:0;overflow-wrap:anywhere}
.rs-dish strong{font-weight:600;font-size:1rem}
.rs-dish small{display:block;font-size:.82rem;color:#6b7280;margin-top:3px;line-height:1.45}
.rs-dots{flex:1;min-width:16px;border-bottom:1px dotted #c9bda6;transform:translateY(-4px)}
.rs-price{flex:none;font-weight:700;color:#1f3a2c;white-space:nowrap;background:#eef4ef;border-radius:999px;padding:.15rem .65rem;font-size:.92rem}
.rs-empty{text-align:center;color:#6b7280;padding:2.5rem 0}
.rs-note{margin:1.5rem 0 0;font-size:.82rem;color:#6b7280;background:#f7f0e2;border-radius:10px;padding:.7rem .9rem}
.rs-menu-foot{padding:.9rem 1.5rem;border-top:1px solid #eadfcb;display:flex;justify-content:flex-end;background:#fffdf8}
.rs-menu-foot .rs-btn{margin-top:0}
@media (max-width:520px){.rs-overlay{padding:0;align-items:flex-end}.rs-menu{height:92vh;border-radius:20px 20px 0 0}.rs-menu-head,.rs-tools,.rs-menu-body,.rs-menu-foot{padding-left:1rem;padding-right:1rem}.rs-menu-foot .rs-btn{flex:1;justify-content:center}}
.rs-btn:hover{background:#16301f}
.rs-btn:focus-visible,.rs-nav:focus-visible{outline:2px solid #a16207;outline-offset:2px}
@media (max-width:760px){.rs{grid-template-columns:1fr;margin-top:1.75rem}.rs-photo{min-height:0;aspect-ratio:16/10}.rs-btn{align-self:stretch;justify-content:center}}
@media (prefers-reduced-motion:reduce){.rs-overlay,.rs-menu{animation:none}}
@media (prefers-reduced-motion:reduce){.rs-overlay,.rs-menu{animation:none}}
`
