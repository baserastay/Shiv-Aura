'use client'

// Floating white header: logo + hotel name on the left, links on the right (the open page's link in gold),
// a menu button on phones. Name and logo come from Admin → "Site & Brand".
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useSite, useText } from '@/lib/useContent'

// the built-in logo has its name beside the roof; the header uses a copy with the name under the roof
const STACKED: Record<string, string> = { '/Images/ShivAura_logo.png': '/Images/ShivAura_logo_stacked.png' }

export default function FloatingHeader({ solidAlways = false }: { /** keep the gold background even at the top (pages without a photo at the top) */ solidAlways?: boolean } = {}) {
  const site = useSite()
  const t = useText()
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => setOpen(false), [path])
  // phone menu: close it when the page scrolls, on a tap outside it, or with Escape
  useEffect(() => {
    if (!open) return
    const y0 = window.scrollY
    const onScroll = () => { if (Math.abs(window.scrollY - y0) > 40) setOpen(false) }
    const onDown = (e: PointerEvent) => { if (!(e.target as Element).closest('.fh')) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const links = [
    { href: '/', label: 'Home' },
    { href: '/Gallery', label: t('nav_rooms') },
    { href: '/contact', label: t('nav_contact') },
  ]
  const isOn = (h: string) => (h === '/' ? path === '/' : path?.startsWith(h))

  return (
    <header className={'fh' + (open ? ' fh-open' : '') + (solid || solidAlways ? ' fh-solid' : '')}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <Link href="/" className="fh-brand">
        {/* the logo already shows the name; the name is written out only when there is no logo */}
        {site.logo ? <img src={STACKED[site.logo] ?? site.logo} alt={site.name} /> : <span>{site.name}</span>}
      </Link>
      <nav aria-label="Main">
        {links.map(l => <Link key={l.href} href={l.href} className={isOn(l.href) ? 'fh-on' : ''}>{l.label}</Link>)}
      </nav>
      <button type="button" className="fh-menu" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <i /><i /><i />
      </button>
    </header>
  )
}

const CSS = `
/* dark glass header with gold accents; a little more solid once the page is scrolled */
.fh{position:fixed;top:14px;left:14px;right:14px;z-index:60;display:flex;align-items:center;gap:1.5rem;padding:.6rem clamp(1rem,4.5vw,4.5rem);
  background:linear-gradient(135deg,rgba(18,22,19,.72),rgba(31,45,36,.62));backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);
  border:1px solid rgba(226,199,157,.28);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.06);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;animation:fh-in .36s ease both;transition:background .24s,box-shadow .24s,border-color .24s}
.fh-solid{background:linear-gradient(135deg,rgba(15,19,16,.94),rgba(28,42,33,.92));border-color:rgba(226,199,157,.4);box-shadow:0 12px 34px rgba(0,0,0,.35)}
.fh-brand{display:flex;align-items:center;gap:.9rem;margin-right:auto;text-decoration:none;color:#fff;min-width:0}
.fh-brand img{height:58px;width:auto;max-width:200px;object-fit:contain;transition:transform .15s}
.fh-brand:hover img{transform:scale(1.04)}
.fh-brand span{font-size:clamp(1rem,2.2vw,1.6rem);font-weight:700;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e2c79d}
.fh nav{display:flex;align-items:center;gap:clamp(1rem,3vw,2.8rem)}
.fh nav a{position:relative;color:rgba(255,255,255,.88);font-weight:600;font-size:1.05rem;text-decoration:none;padding:.35rem 0;transition:color .15s}
.fh nav a:not(.fh-book)::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px;border-radius:2px;background:#e2c79d;transform:scaleX(0);transition:transform .18s ease}
.fh nav a:hover{color:#fff}
.fh nav a:hover::after,.fh nav a.fh-on::after{transform:scaleX(1)}
.fh nav a.fh-on{color:#e2c79d}
.fh nav a.fh-book{background:linear-gradient(135deg,#d9bb8c,#b8935f);color:#1a1712;padding:.6rem 1.35rem;border-radius:10px;box-shadow:0 6px 18px -6px rgba(217,187,140,.7);transition:filter .15s,transform .15s}
.fh nav a.fh-book:hover{filter:brightness(1.08);color:#1a1712;transform:translateY(-2px)}
.fh-menu{display:none;background:none;border:0;width:40px;height:40px;padding:8px;cursor:pointer;flex-direction:column;justify-content:center;gap:5px}
.fh-menu i{display:block;height:2.5px;border-radius:2px;background:#e2c79d;transition:transform .18s,opacity .18s}
.fh-open .fh-menu i:nth-child(1){transform:translateY(7.5px) rotate(45deg)}
.fh-open .fh-menu i:nth-child(2){opacity:0}
.fh-open .fh-menu i:nth-child(3){transform:translateY(-7.5px) rotate(-45deg)}
@keyframes fh-in{from{opacity:0;transform:translateY(-20px)}to{opacity:1;transform:none}}
@media (max-width:860px){
  .fh{top:10px;left:10px;right:10px;padding:.45rem .8rem;border-radius:14px}
  .fh-brand img{height:46px}
  .fh-menu{display:flex}
  .fh nav{position:absolute;top:calc(100% + 8px);left:0;right:0;flex-direction:column;align-items:stretch;gap:0;
    background:linear-gradient(160deg,rgba(15,19,16,.97),rgba(28,42,33,.97));border:1px solid rgba(226,199,157,.3);border-radius:14px;box-shadow:0 16px 36px rgba(0,0,0,.35);
    padding:.5rem;opacity:0;transform:translateY(-10px);pointer-events:none;transition:opacity .15s,transform .15s}
  .fh-open nav{opacity:1;transform:none;pointer-events:auto}
  .fh nav a{padding:.85rem 1rem;border-radius:10px}
  .fh nav a:not(.fh-book)::after{display:none}
  .fh nav a.fh-on{background:rgba(226,199,157,.12)}
  .fh nav a.fh-book{text-align:center;margin-top:.3rem}
}
`
