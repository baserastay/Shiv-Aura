import type { Metadata } from 'next'
import { getInitialContent } from '@/lib/serverContent'
import { siteOf } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  const { name } = siteOf(await getInitialContent())
  const title = `Rooms & Stays | Check Availability | ${name}`
  const description = `See the room categories at ${name} with photos and prices. Pick your dates to check availability, then book direct.`
  return {
    title,
    description,
    keywords: 'rooms, room photos, room types, standard room, deluxe room, super deluxe room, room availability, room booking, stay in gurgaon, stay in noida, stay in delhi ncr',
    openGraph: { title, description, type: 'website', url: 'https://aravalifarm.com/Gallery' },
    alternates: { canonical: 'https://aravalifarm.com/Gallery' },
  }
}

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
