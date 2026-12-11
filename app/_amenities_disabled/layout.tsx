import type { Metadata } from 'next'
import { getInitialContent } from '@/lib/serverContent'
import { siteOf } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  const { name } = siteOf(await getInitialContent())
  const title = `Amenities & Facilities | ${name}`
  const description = `Amenities at ${name}: air-conditioned rooms, free Wi-Fi, parking, pool, dining and more. See everything that is included in your stay.`
  return {
    title,
    description,
    keywords: 'amenities, facilities, stay with pool, parking, free wifi, air conditioned rooms, stay in gurgaon, stay in delhi ncr',
    openGraph: { title, description, type: 'website', url: 'https://aravalifarm.com/amenities' },
    alternates: { canonical: 'https://aravalifarm.com/amenities' },
  }
}

export default function AmenitiesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}

