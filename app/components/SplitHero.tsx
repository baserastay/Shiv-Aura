'use client'

// Home hero: one white card — greeting, three points and "Book Your Stay" on the left,
// a photo slider on the right where the next photo peeks in. Photos, button text and link come from Admin → Hero.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useContent, useSite } from '@/lib/useContent'

const POINTS = ['Three kinds of rooms: Standard, Deluxe and Super Deluxe', 'Good for work trips, and for the whole family', 'Home-style food from our kitchen']

export default function SplitHero() {
  const content = useContent()
  const site = useSite()
  const slides = (content?.hero?.slides ?? []).filter(s => s?.image)
  const n = slides.length
  const [at, setAt] = useState(0)
  const pause = useRef(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    if (n < 2) return
    const id = setInterval(() => { if (!pause.current) setAt(a => (a + 1) % n) }, 4500)
    return () => clearInterval(id)
  }, [n])

  const link = (content?.hero?.buttonLink ?? '').trim() || '/Gallery'
  const go = (d: number) => n && setAt(a => (a + d + n) % n)

  return (
    <section className="sh">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="sh-card">
        <div className="sh-text">
          <h1>
            <span className="sh-l1">Namaste,</span>
            <span className="sh-l2">{site.name}</span>
            <span className="sh-l3" lang="hi">में आपका स्वागत है</span>
          </h1>
          <ul>
            {[site.tagline, ...POINTS].filter(Boolean).slice(0, 3).map((p, i) => <li key={i} style={{ animationDelay: `${0.3 + i * 0.07}s` }}>{p}</li>)}
          </ul>
          <Link href={link} className="sh-btn">{content?.hero?.buttonText?.trim() || 'Book Your Stay'}</Link>
        </div>

        <div className="sh-slider" onMouseEnter={() => (pause.current = true)} onMouseLeave={() => (pause.current = false)}
          onTouchStart={e => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={e => { if (touchX.current === null) return; const d = e.changedTouches[0].clientX - touchX.current; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); touchX.current = null }}>
          <div className="sh-track" style={{ transform: `translateX(calc(${-at} * (var(--sh-w) + var(--sh-gap))))` }}>
            {slides.map((s, i) => (
              <div key={i} className={'sh-slide' + (i === at ? ' sh-cur' : '')} onClick={() => i !== at && setAt(i)}>
                <img src={s.image} alt={s.alt || site.name} loading={i < 2 ? 'eager' : 'lazy'} />
              </div>
            ))}
          </div>
          <button type="button" className="sh-scroll" onClick={() => {
            const card = (document.querySelector('.sh-card') as HTMLElement | null)
            window.scrollTo({ top: (card?.offsetTop ?? 0) + (card?.offsetHeight ?? window.innerHeight), behavior: 'smooth' })
          }}>
            <span>Scroll down to explore</span>
            <i aria-hidden="true" />
          </button>
          {n > 1 && (<>
            <button type="button" className="sh-arrow sh-prev" aria-label="Previous photo" onClick={() => go(-1)}>‹</button>
            <button type="button" className="sh-arrow sh-next" aria-label="Next photo" onClick={() => go(1)}>›</button>
            <span className="sh-count">{String(at + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            <div className="sh-dots">
              {slides.map((_, i) => <button key={i} type="button" aria-label={`Photo ${i + 1}`} className={i === at ? 'sh-on' : ''} onClick={() => setAt(i)} />)}
            </div>
          </>)}
        </div>
      </div>
    </section>
  )
}

const CSS = `
.sh{padding:0;background:#f7f3ec;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
/* the photo slider covers the whole card; a dark shade on the left keeps the text readable */
/* full screen: edge to edge and the whole height of the window; the floating header sits on top of it */
.sh-card{position:relative;display:grid;grid-template-columns:minmax(0,640px) 1fr;width:100%;margin:0;border-radius:0;overflow:hidden;
  height:100vh;height:100svh;min-height:600px;background:#1f2a22;isolation:isolate}
.sh-text{position:relative;z-index:2;padding:110px clamp(1.6rem,6vw,6rem) 2rem;display:flex;flex-direction:column;justify-content:center;color:#fff;pointer-events:none}
.sh-text>*{pointer-events:auto}
.sh-text h1{margin:0 0 1.2rem;display:flex;flex-direction:column;gap:.4rem;font-weight:800;color:#fff;text-transform:none;font-family:inherit;text-shadow:0 4px 24px rgba(0,0,0,.35)}
.sh-text h1>span{animation:sh-up .42s cubic-bezier(.2,.8,.2,1) both}
.sh-l1,.sh-l2{font-size:clamp(2rem,3.6vw,3.3rem);line-height:1.15}
.sh-l2{color:#e2c79d;animation-delay:.07s!important}
.sh-l3{font-size:clamp(2rem,3.6vw,3.3rem);line-height:1.35;animation-delay:.14s!important}
.sh-text ul{margin:0 0 1.8rem;padding-left:1.25rem;display:flex;flex-direction:column;gap:.7rem}
.sh-text li{font-size:clamp(1rem,1.25vw,1.18rem);font-weight:600;color:rgba(255,255,255,.92);line-height:1.35;animation:sh-up .42s cubic-bezier(.2,.8,.2,1) both}
.sh-text li::marker{color:#e2c79d}
.sh-btn{align-self:flex-start;background:#c9a46e;color:#fff!important;font-weight:700;font-size:1.05rem;padding:.95rem 2.2rem;border-radius:10px;text-decoration:none;
  box-shadow:0 8px 22px -8px rgba(197,164,126,.8);transition:background .15s,transform .15s;animation:sh-up .42s .51s cubic-bezier(.2,.8,.2,1) both}
.sh-btn:hover{background:#fff;color:#1f3a2c!important;transform:translateY(-3px)}

.sh-slider{position:absolute;inset:0;z-index:1;overflow:hidden}
.sh-slider::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,rgba(12,18,14,.88) 0%,rgba(12,18,14,.68) 35%,rgba(12,18,14,.12) 70%,rgba(12,18,14,.04) 100%),linear-gradient(0deg,rgba(0,0,0,.4),transparent 30%)}
.sh-track{display:flex;height:100%;transition:transform .54s cubic-bezier(.65,0,.25,1);--sh-w:100%;--sh-gap:0px}
.sh-slider{--sh-w:100%;--sh-gap:0px}
.sh-slide{position:relative;flex:0 0 100%;height:100%;overflow:hidden;background:#1f2a22}
.sh-slide img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.1);transition:transform 4.2s ease-out}
.sh-cur img{transform:scale(1)}
.sh-arrow{position:absolute;bottom:22px;z-index:3;width:46px;height:46px;border:1px solid rgba(255,255,255,.5);border-radius:50%;background:rgba(255,255,255,.15);backdrop-filter:blur(6px);color:#fff;
  font-size:1.8rem;line-height:1;display:grid;place-items:center;padding:0 0 4px;cursor:pointer;transition:background .15s,color .15s,transform .15s}
.sh-arrow:hover{background:#fff;color:#1f3a2c;transform:scale(1.08)}
.sh-prev{right:clamp(78px,5vw + 56px,120px)}
.sh-next{right:clamp(22px,5vw,64px)}
.sh-count{position:absolute;right:clamp(22px,5vw,64px);top:112px;z-index:3;background:rgba(0,0,0,.45);color:#fff;font-size:.85rem;font-weight:600;letter-spacing:.08em;padding:.35rem .75rem;border-radius:999px;backdrop-filter:blur(4px)}
.sh-dots{position:absolute;right:clamp(140px,5vw + 120px,184px);bottom:38px;z-index:3;display:flex;gap:8px}
.sh-dots button{width:9px;height:9px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.5);cursor:pointer;transition:background .18s,width .21s}
.sh-dots button.sh-on{background:#fff;width:26px}
/* "Scroll Down to explore" with a line that runs downward, bottom centre */
.sh-scroll{position:absolute;left:0;right:0;margin:0 auto;width:max-content;bottom:22px;z-index:3;display:flex;flex-direction:column;align-items:center;gap:12px;
  background:none;border:0;padding:6px 10px;cursor:pointer;color:#fff;font:400 clamp(1rem,1.4vw,1.25rem)/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.04em;
  text-shadow:0 2px 12px rgba(0,0,0,.5);animation:sh-up .48s .72s cubic-bezier(.2,.8,.2,1) both}
.sh-scroll i{position:relative;display:block;width:2px;height:42px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}
.sh-scroll i::after{content:"";position:absolute;left:0;top:-100%;width:100%;height:100%;background:#fff;animation:sh-line 1.08s cubic-bezier(.6,0,.3,1) infinite}
@keyframes sh-line{0%{top:-100%}60%{top:0}100%{top:100%}}
.sh-scroll:hover span{color:#e2c79d}
.sh-scroll:focus-visible{outline:2px solid #e2c79d;outline-offset:4px;border-radius:6px}
@keyframes sh-up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (max-width:860px){
  .sh-card{grid-template-columns:1fr;min-height:560px}
  .sh-slider::after{background:linear-gradient(180deg,rgba(12,18,14,.6),rgba(12,18,14,.82) 50%,rgba(12,18,14,.9))}
  .sh-text{padding:96px 1.2rem 5.5rem}
  .sh-count{top:84px;right:14px}
  .sh-text li{font-size:1rem}
  .sh-btn{align-self:stretch;text-align:center}
  .sh-dots{right:auto;left:1.2rem;bottom:38px}
  .sh-arrow{width:40px;height:40px;bottom:22px;font-size:1.5rem}
  .sh-prev{right:70px}
  .sh-scroll{bottom:78px;font-size:.95rem;gap:10px}
  .sh-scroll i{height:34px}
  .sh-text{padding-bottom:9rem}
}
@media (prefers-reduced-motion:reduce){.sh *{animation:none!important;transition:none!important}}
`
