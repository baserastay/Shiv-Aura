'use client'

// Dark footer matching the header: brand + tagline, page links, ways to get in touch, copyright.
// Name, tagline, logo, Instagram and the copyright note come from Admin → "Site & Brand";
// phone / WhatsApp from Admin → "Send Us a Message" (first phone). "Go to Admin" shows on the Contact page only.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { usePrimaryContact } from '@/lib/contactInfo'
import { useSite, useText } from '@/lib/useContent'

// small line icons (stroke follows the text colour)
const ICONS: Record<string, JSX.Element> = {
  home: <path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10" />,
  book: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" /></>,
  contact: <path d="M4 5h16v11H8l-4 4zM8 9h8M8 12h5" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  whatsapp: <><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9a4 4 0 0 1-2.2-2.2l.9-1-1-2z" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></>,
}
const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <span className={`ft-ic ft-ic-${name}`} aria-hidden="true">
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
  </span>
)

const STACKED: Record<string, string> = { '/Images/ShivAura_logo.png': '/Images/ShivAura_logo_stacked.png' }

export default function Footer() {
  const showAdmin = usePathname()?.toLowerCase() === '/contact'
  const contact = usePrimaryContact()
  const site = useSite()
  const t = useText()

  return (
    <footer className="ft">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="ft-top">
        <div className="ft-brand">
          {site.logo ? <img src={STACKED[site.logo] ?? site.logo} alt={site.name} /> : <h2>{site.name}</h2>}
          {site.tagline && <p>{site.tagline}</p>}
          <Link href="/Gallery" className="ft-cta">Book a room</Link>
        </div>

        <nav className="ft-col" aria-label="Footer">
          <h3>{t('footer_links_title')}</h3>
          <Link href="/"><Icon name="home" />{t('nav_home')}</Link>
          <Link href="/Gallery"><Icon name="book" />{t('nav_rooms')}</Link>
          <Link href="/contact"><Icon name="contact" />{t('nav_contact')}</Link>
        </nav>

        <div className="ft-col">
          <h3>{t('footer_contact_title')}</h3>
          <a href={`tel:${contact.tel}`}><Icon name="phone" />{t('footer_call')} · {contact.display}</a>
          <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />{t('word_whatsapp')}</a>
          {site.email && <a href={`mailto:${site.email}`}><Icon name="mail" />{site.email}</a>}
          {site.instagram && <a href={site.instagram} target="_blank" rel="noopener noreferrer"><Icon name="instagram" />{t('footer_instagram')}</a>}
        </div>
      </div>

      <div className="ft-bottom">
        <p>© {new Date().getFullYear()} {site.name}{site.footerNote ? ` — ${site.footerNote}` : ''}</p>
        {showAdmin && <Link href="/admin" className="ft-admin">{t('footer_admin')}</Link>}
      </div>
    </footer>
  )
}

const CSS = `
.ft{margin-top:3rem;background:#efe7da;
  color:#4b4338;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;border-top:1px solid #e0d3bd}
.ft-top{display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:2.5rem;max-width:1180px;margin:0 auto;padding:3.5rem 1.5rem 2.5rem}
.ft-brand img{height:76px;width:auto;margin-bottom:1rem;filter:brightness(0);opacity:.82}
.ft-brand h2{margin:0 0 .6rem;color:#1f3a2c;font-size:2rem;font-weight:800;text-transform:none}
.ft-brand p{margin:0 0 1.4rem;font-size:1rem;line-height:1.6;max-width:32ch}
.ft-cta{display:inline-flex;align-items:center;min-height:46px;padding:0 1.4rem;border-radius:10px;background:linear-gradient(135deg,#d9bb8c,#b8935f);color:#141a16!important;font-weight:700;text-decoration:none;
  box-shadow:0 8px 22px -10px rgba(217,187,140,.8);transition:filter .15s,transform .15s}
.ft-cta:hover{filter:brightness(1.08);transform:translateY(-2px)}
.ft-col{display:flex;flex-direction:column;gap:.2rem}
.ft-col h3{margin:0 0 .8rem;color:#a9824c;font-size:.78rem;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
.ft-col a{display:flex;align-items:center;gap:.55rem;min-height:40px;color:#2b2620;text-decoration:none;font-size:.98rem;transition:color .12s,transform .12s;overflow-wrap:anywhere}
.ft-col a:hover{color:#a9824c;transform:translateX(4px)}
.ft-ic{flex:none;display:inline-flex;color:#a9824c;transition:color .12s}
.ft-col a:hover .ft-ic{color:#1f3a2c}
.ft-bottom{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;max-width:1180px;margin:0 auto;padding:1.2rem 1.5rem 1.6rem;border-top:1px solid #e0d3bd;font-size:.85rem;color:#7a6f60}
.ft-bottom p{margin:0}
.ft-admin{padding:.5rem 1rem;border:1px solid #c9a46e;border-radius:3px;color:#a9824c;text-decoration:none;font-weight:600;transition:background .12s}
.ft-admin:hover{background:#fff}
@media (max-width:820px){
  .ft-top{grid-template-columns:1fr 1fr;padding:2.5rem 1.2rem 2rem}
  .ft-brand{grid-column:1/-1}
}
@media (max-width:520px){
  .ft-top{grid-template-columns:1fr;text-align:center}
  .ft-brand img{margin:0 auto 1rem}
  .ft-brand p{margin-left:auto;margin-right:auto}
  .ft-col{align-items:center}
  .ft-col a:hover{transform:none}
  .ft-bottom{justify-content:center;text-align:center}
}
`
