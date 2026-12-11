import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PropertyDetails from '@/app/components/PropertyDetails'
import Footer from '@/app/components/Footer'
import FloatingHeader from '@/app/components/FloatingHeader'
import ScrollToTopButton from '@/app/components/ScrollToTopButton'
import { getInitialContent } from '@/lib/serverContent'
import { siteOf } from '@/lib/site'
import { visibleRooms } from '@/lib/rooms'

export const dynamic = 'force-dynamic'

type Props = { params: { id: string } }

const safeId = (raw: string) => { try { return decodeURIComponent(raw) } catch { return raw } }

// Each property gets its own browser-tab / search-result title
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const content = await getInitialContent()
  const p = content?.properties.find(x => x.id === safeId(params.id))
  const brand = siteOf(content).name
  if (!p) return content ? { title: `Property not found | ${brand}`, robots: { index: false } } : {}
  const title = `${p.title || p.cardTitle} | ${brand}`
  // room categories make a useful search-result line: "Deluxe Room, Suite · …"
  const rooms = visibleRooms(p).map(r => r.name.trim()).join(', ')
  const description = [rooms && `Rooms: ${rooms}`, (p.description || '').replace(/\s+/g, ' ').trim()].filter(Boolean).join(' · ').slice(0, 160) || undefined
  return { title, description, alternates: { canonical: `https://aravalifarm.com/property/${p.id}` }, openGraph: { title, description, images: p.coverImage || p.images?.[0] ? [p.coverImage || p.images[0]] : undefined } }
}

export default async function PropertyPage({ params }: Props) {
  const propertyId = safeId(params.id)
  // Unknown, hidden or deleted property → a real 404 page. If the content could not be loaded
  // at all (backend down) the page still renders and the browser retries.
  const content = await getInitialContent()
  if (content && !content.properties.some(p => p.id === propertyId)) notFound()

  return (
    <main style={{ background: '#f7f3ec', minHeight: '100vh' }}>
      <FloatingHeader solidAlways />
      <div style={{ paddingTop: 96 }}>
        <PropertyDetails propertyId={propertyId} />
      </div>
      <Footer />

      {/* Scroll to Top Button - appears only when footer is visible */}
      <ScrollToTopButton />
    </main>
  )
}
