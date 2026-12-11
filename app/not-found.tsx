import Link from 'next/link'
import { getInitialContent } from '@/lib/serverContent'
import { siteOf } from '@/lib/site'
import { textOf } from '@/lib/texts'

export async function generateMetadata() {
  const content = await getInitialContent()
  return { title: `${textOf(content, 'nf_tab_title')} | ${siteOf(content).name}`, robots: { index: false } }
}

export default async function NotFound() {
  const content = await getInitialContent()
  const site = siteOf(content)
  const t = (key: Parameters<typeof textOf>[1]) => textOf(content, key)
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f1eb', padding: 24, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif', textTransform: 'none' }}>
      <div style={{ textAlign: 'center', maxWidth: 460 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={site.logo} alt={site.name} style={{ height: 44, width: 'auto', maxWidth: '80vw', marginBottom: 24, background: '#1f3d2b', padding: '12px 18px', borderRadius: 12, boxSizing: 'border-box' }} />
        <h1 style={{ fontSize: '1.6rem', color: '#1f3d2b', margin: '0 0 10px' }}>{t('nf_title')}</h1>
        <p style={{ color: '#5a5a5a', lineHeight: 1.6, margin: '0 0 24px' }}>
          {t('nf_text')}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/Gallery" style={{ background: '#1f3d2b', color: '#fff', padding: '12px 22px', borderRadius: 999, textDecoration: 'none', fontWeight: 600 }}>{t('nf_rooms_button')}</Link>
          <Link href="/" style={{ border: '1px solid #1f3d2b', color: '#1f3d2b', padding: '12px 22px', borderRadius: 999, textDecoration: 'none', fontWeight: 600 }}>{t('sys_home_button')}</Link>
          <Link href="/contact" style={{ border: '1px solid #1f3d2b', color: '#1f3d2b', padding: '12px 22px', borderRadius: 999, textDecoration: 'none', fontWeight: 600 }}>{t('sys_contact_button')}</Link>
        </div>
      </div>
    </main>
  )
}
