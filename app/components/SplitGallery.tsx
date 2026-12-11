'use client'

// The listing on the Gallery page. Properties are no longer sorted into Farmhouse / Hotel sections:
// it is one list, and each property shows its own room types (Standard, Deluxe, Super Deluxe…).
import PropertyGallery from '@/app/components/PropertyGallery'

type Stay = { checkIn: string; checkOut: string; guestsMin?: number } | null

export default function SplitGallery({ stay }: { stay?: Stay }) {
  return <PropertyGallery stay={stay} />
}
