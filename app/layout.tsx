import './globals.css'
import './mobile.css'
import './theme.css'
import localFont from 'next/font/local'
import { Cormorant_Garamond, DM_Sans } from 'next/font/google'
import { ContentProvider } from '@/lib/useContent'
import { getInitialContent } from '@/lib/serverContent'
import StyledJsxRegistry from './StyledJsxRegistry'
import RefreshToHome from './components/RefreshToHome'
import type { Metadata } from 'next'
import { siteOf } from '@/lib/site'

const inter = localFont({
  src: '../public/fonts/customfont.ttf',
  variable: '--font-custom'
})

// Headings: an old-style serif; text: a plain, friendly sans
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], style: ['normal', 'italic'], variable: '--sa-serif', display: 'swap' })
const sans = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--sa-sans', display: 'swap' })

// Browser-tab title, search-result text and social-share card. The name and tagline come from Admin → "Site & Brand".
export async function generateMetadata(): Promise<Metadata> {
  const site = siteOf(await getInitialContent())
  const title = `${site.name} | Rooms & Stays – Book Direct`
  const description = `${site.tagline ? site.tagline + '. ' : ''}Book rooms directly with ${site.name}: choose Standard, Deluxe or Super Deluxe, check availability for your dates and send an enquiry in a minute. Clean rooms, friendly service and the best direct price.`
  return {
    // base for social-share image links (same site address the canonical links already use)
    metadataBase: new URL('https://aravalifarm.com'),
    title,
    description,
    keywords: 'room booking, book rooms direct, standard room, deluxe room, super deluxe room, rooms in gurgaon, rooms in noida, stay in delhi ncr, family stay, couple friendly stay, room availability',
    icons: {
      // small dedicated icons (the old one was a 2.3 MB photo downloaded on every page)
      icon: [
        { url: '/icon-32.png', sizes: '32x32', type: 'image/png' },
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      ],
      apple: '/apple-touch-icon.png',
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: 'https://aravalifarm.com',
      siteName: site.name,
      images: [{ url: '/Images/Aravali Farm Images/Pool-1.png', width: 1200, height: 630, alt: `${site.name} – rooms and stays` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/Images/Aravali Farm Images/Pool-1.png'],
    },
    alternates: {
      canonical: 'https://aravalifarm.com',
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // website content is loaded here so every page renders with its data (no jumping on load)
  const initialContent = await getInitialContent()
  // same number the admin sets under "Send Us a Message" (first phone); the old fixed one is only a fallback
  const site = siteOf(initialContent)
  const mainPhone = initialContent?.contact?.phones?.find(p => p?.number || p?.whatsapp)
  const telephone = (mainPhone?.number || (mainPhone?.whatsapp ? '+' + mainPhone.whatsapp : '') || '+91-7903962473').trim()
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: site.name,
    description: `${site.tagline ? site.tagline + '. ' : ''}Rooms and stays by ${site.name}. Choose your room type, check availability and book direct.`,
    image: 'https://aravalifarm.com/Images/Aravali Farm Images/Pool-1.png',
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.name,
      addressLocality: 'Gurgaon',
      addressRegion: 'Haryana',
      postalCode: '122001',
      addressCountry: 'IN'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: '28.2918',
      longitude: '76.9234'
    },
    url: 'https://aravalifarm.com',
    telephone,
    priceRange: '₹₹',
    starRating: {
      '@type': 'Rating',
      ratingValue: '4.5',
      bestRating: '5'
    },
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Air Conditioning', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Free WiFi', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Parking', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Daily Housekeeping', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Room Service', value: true },
      { '@type': 'LocationFeatureSpecification', name: '24-hour Front Desk', value: true },
    ],
    servesCuisine: 'Indian',
    acceptsReservations: 'https://aravalifarm.com/contact',
    areaServed: {
      '@type': 'City',
      name: 'Gurgaon'
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.5',
      reviewCount: '50'
    }
  }

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <head>
        {/* Google Fonts for Footer */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Poppins:wght@200;300;400;500;600;700&family=Montserrat:wght@600;700;800&display=swap" rel="stylesheet" />
        {/* Google tag (gtag.js) */}
        <script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-1NZK6KW20J"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-1NZK6KW20J');
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </head>
      <body className={inter.className}><StyledJsxRegistry><ContentProvider initial={initialContent}><RefreshToHome />{children}</ContentProvider></StyledJsxRegistry></body>
    </html>
  )
}
