'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import ImageModal from '@/app/components/ImageModal'
import { useContent, useSite, useText, useBookingOptions, fillNodes } from '@/lib/useContent'
import { phoneLinks, usePrimaryContact } from '@/lib/contactInfo'
import { useDialog } from '@/app/components/useDialog'
import { PlatformBadges } from '@/lib/platforms'
import { saveEnquiry, sendEnquiryEmail, validPhone, todayKey } from '@/lib/saveEnquiry'
import { stayNights, NO_PHOTO } from '@/app/components/PropertyGallery'
import { visibleRooms, roomPriceLabel, perNight, roomTitle } from '@/lib/rooms'

interface PropertyDetailsProps {
  propertyId: string
}

// inline form messages (same look as the contact page's field errors)
const errorText: React.CSSProperties = { color: '#dc2626', fontSize: '0.875rem', marginTop: '0.5rem', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }

interface Property {
  id: string
  title: string
  location: string
  price: string
  bedrooms: number
  bathrooms: number
  images: string[]
  description: string
  amenities: string[]
  faqs: Array<{
    question: string
    answer: string
  }>
}

// FAQ Item Component
function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div style={{
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      overflow: 'hidden',
      transition: 'all 0.3s ease'
    }}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%',
          padding: '1rem 1.25rem',
          background: isOpen ? '#f9fafb' : 'white',
          border: 'none',
          textAlign: 'left',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'all 0.3s ease',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        }}
        onMouseOver={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = '#f9fafb'
          }
        }}
        onMouseOut={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = 'white'
          }
        }}
      >
        <span style={{
          fontSize: '1rem',
          fontWeight: '600',
          color: '#1f2937',
          flex: 1,
          paddingRight: '1rem'
        }}>
          {question}
        </span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.3s ease',
            color: '#6b7280',
            flexShrink: 0
          }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {isOpen && (
        <div style={{
          padding: '1rem 1.25rem',
          background: '#f9fafb',
          borderTop: '1px solid #e5e7eb',
          fontSize: '0.95rem',
          lineHeight: '1.6',
          color: '#4b5563',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          animation: 'fadeIn 0.3s ease'
        }}>
          {answer}
        </div>
      )}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

// Success Modal Component
function SuccessModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const contact = useContent()?.contact
  // Numbers come from Admin → "Send Us a Message"; rows without a usable number are skipped,
  // and the main number is shown when the list is empty.
  const primary = usePrimaryContact()
  const t = useText()
  const rows = (contact?.phones ?? []).map(phoneLinks).filter(r => r.display)
  const phoneNumbers = rows.length ? rows : [primary]

  // dialog behaviour: page scroll locked, focus moved in / restored, Tab kept inside, Escape closes
  const cardRef = React.useRef<HTMLDivElement>(null)
  useDialog(isOpen, onClose, cardRef)

  // Auto-close after 10 seconds
  React.useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onClose()
      }, 10000)
      
      return () => clearTimeout(timer)
    }
  }, [isOpen, onClose])

  // An impatient double-click on "Send" must not land on the backdrop and dismiss this at once
  const openedAt = React.useRef(0)
  React.useEffect(() => { if (isOpen) openedAt.current = Date.now() }, [isOpen])
  const backdropClose = () => { if (Date.now() - openedAt.current > 700) onClose() }

  if (!isOpen) return null

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem'
    }} onClick={backdropClose}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '1.75rem 1.75rem 1.75rem 1.75rem',
        maxWidth: '500px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
        animation: 'slideIn 0.3s ease',
        position: 'relative',
        margin: 'auto',
        outline: 'none'
      }} onClick={(e) => e.stopPropagation()} ref={cardRef} role="dialog" aria-modal="true" aria-labelledby="success-modal-title" tabIndex={-1}>
        {/* Close Button Icon - Top Right */}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            color: '#6b7280',
            transition: 'all 0.2s ease',
            zIndex: 10
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#f3f4f6'
            e.currentTarget.style.color = '#1f2937'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
            e.currentTarget.style.color = '#6b7280'
          }}
        >
          ✕
        </button>
        {/* Success Icon */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '1rem'
        }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #2a5139 0%, #1f3a2c 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem'
          }}>
            ✓
          </div>
        </div>

        {/* Success Message */}
<h2 id="success-modal-title" style={{
  textAlign: 'center',
  fontSize: '1.5rem',
  fontWeight: 'bold',
  fontFamily: 'Inter, Arial, sans-serif',
  color: '#1a202c',
  marginBottom: '0.25rem'
}}>
  {contact?.successTitle ?? 'Message Sent Successfully!'}
</h2>

<p style={{
  textAlign: 'center',
  color: '#1f3a2c',
  fontSize: '0.9rem',
  fontWeight: '300', // thin text
  fontFamily: 'Inter, Arial, sans-serif',
  marginBottom: '1.25rem'
}}>
  {contact?.successMessage ?? "Thank you for contacting us! We'll get back to you soon."}
</p>


        {/* Mobile Numbers and WhatsApp Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          marginBottom: '1rem'
        }}>
          {phoneNumbers.map((phone, index) => (
            <div key={index} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem',
              background: '#f7f3ec',
              borderRadius: '10px',
              border: '1px solid #e5e7eb',
              flexWrap: 'wrap',
                fontWeight: '300', // thin text
  fontFamily: 'Inter, Arial, sans-serif',
            }}>
              <div style={{
                width: '35px',
                height: '35px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #25D366 0%, #20BA5A 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                flexShrink: 0,
                  fontWeight: '300', // thin text
  fontFamily: 'Inter, Arial, sans-serif',
              }}>
                📱
              </div>
              {/* number keeps the spare width; if the row wraps on a narrow phone the WhatsApp button fills its own line */}
              <div style={{ flex: '999 0 auto' }}>
                <p style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: '#374151',
                  fontWeight: '600',
                  whiteSpace: 'nowrap' // a phone number must never break in the middle
                }}>
                  {phone.display}
                </p>
              </div>
              {/* no WhatsApp button without a number (it would open a bare wa.me link) */}
              {phone.whatsapp && <a
                href={phone.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #25D366 0%, #20BA5A 100%)',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)',
                  whiteSpace: 'nowrap',
                  flex: '1 0 auto'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(37, 211, 102, 0.4)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(37, 211, 102, 0.3)'
                }}
              >
                <span aria-hidden="true" style={{ marginRight: '0.4rem', fontSize: '0.95rem' }}>💬</span>
                {t('word_whatsapp')}
              </a>}
            </div>
          ))}
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          style={{
            width: '100%',
            padding: '0.75rem 1.25rem',
            background: 'linear-gradient(135deg, #2a5139 0%, #1f3a2c 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.95rem',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.3s ease'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 8px 20px rgba(31, 61, 43, 0.4)'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = 'none'
          }}
        >
          {t('dialog_close')}
        </button>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </div>
  )
}

export default function PropertyDetails({ propertyId }: PropertyDetailsProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [gridCurrentIndex, setGridCurrentIndex] = useState(0)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [inquiryForm, setInquiryForm] = useState({
    selectedProperty: '',
    fullName: '',
    phoneNumber: '',
    email: '',
    numberOfGuests: '',
    numberOfRooms: '',
    checkInDate: '',
    checkOutDate: '',
    message: ''
  })

  const content = useContent()
  const contact = usePrimaryContact()
  const t = useText()
  const { guestOptions, roomOptions, guestLabel, roomLabel } = useBookingOptions()
  // "loaded" = real content arrived (an error body or half an object does not count)
  const loaded = Array.isArray(content?.properties)
  const found = loaded ? content?.properties?.find(p => p?.id === propertyId) : undefined
  // Still nothing after 8 seconds (or something that is not content came back) → stop saying "Loading…"
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (loaded) return
    const t = setTimeout(() => setSlow(true), 8000)
    return () => clearTimeout(t)
  }, [loaded])
  const couldNotLoad = !loaded && (slow || !!content)
  // Room types of this property. One type = nothing to choose, it is simply "the room";
  // several = the guest picks one (or leaves "any") and it is sent with the enquiry.
  const rooms = React.useMemo(() => visibleRooms(found), [found])
  const [pickedRoom, setPickedRoom] = useState('')
  // a hotel page is always about one room: the chosen one, or the first until the guest picks
  const room = rooms.find(r => r.id === pickedRoom) ?? rooms[0]
  const site = useSite()
  // Fallbacks so a half-filled property (no photos, no amenities…) still renders
  // Memoised so the object identity is stable (an effect below depends on it)
  const property = React.useMemo(() => found && {
    ...found,
    images: found.images?.length ? found.images : [NO_PHOTO],
    noPhoto: !found.images?.length, // placeholder is shown whole (contain), not cropped
    amenities: found.amenities ?? [],
    faqs: found.faqs ?? [],
    bookedDates: found.bookedDates ?? [],
    // with a room chosen the page shows THAT room: its name, photos, description and amenities
    ...(room ? {
      title: roomTitle(room.name),
      ...(room.images.length ? { images: room.images, noPhoto: false } : {}),
      description: room.description.trim() || [`${roomTitle(room.name)} at ${site.name}`, room.guests.trim() && `for ${room.guests.trim()}`, (room.features ?? []).length ? `with ${(room.features ?? []).join(' and ')}` : ''].filter(Boolean).join(' ') + '.',
      ...(room.amenities.filter(a => a.trim()).length ? { amenities: room.amenities.filter(a => a.trim()) } : {}),
    } : {}),
  }, [found, room, site.name])

  // Arriving from the Rooms page (/property/1?room=r2#enquiry): that room is already chosen
  const roomFromUrl = useRef(false)
  useEffect(() => {
    if (roomFromUrl.current || !rooms.length) return
    roomFromUrl.current = true
    const q = new URLSearchParams(window.location.search)
    // dates, guests and number of rooms chosen in the Rooms search are carried into the form
    const DAY = /^\d{4}-\d{2}-\d{2}$/
    const pick = (k: string, ok: (v: string) => boolean) => { const v = q.get(k) ?? ''; return ok(v) ? v : '' }
    const pre = { checkInDate: pick('checkIn', v => DAY.test(v)), checkOutDate: pick('checkOut', v => DAY.test(v)), numberOfGuests: pick('guests', v => guestOptions.includes(v)), numberOfRooms: pick('rooms', v => roomOptions.includes(v)) }
    const filled = Object.fromEntries(Object.entries(pre).filter(([, v]) => v))
    if (Object.keys(filled).length) setInquiryForm(prev => ({ ...prev, ...filled }))
    const id = q.get('room')
    if (!id || !rooms.some(r => r.id === id)) return
    setPickedRoom(id)
    if (window.location.hash === '#enquiry') setTimeout(() => document.getElementById('enquiry')?.scrollIntoView({ block: 'start' }), 300)
  }, [rooms])

  // Enquiry form state: sending flag, per-field messages, and the "could not send" message
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitting = useRef(false) // blocks a second submit before React re-renders the disabled button
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [sendFailed, setSendFailed] = useState(false)
  const today = todayKey()
  const nextDay = (k: string) => { const d = new Date(k + 'T00:00:00'); if (isNaN(d.getTime())) return today; d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  // Same rule as the Gallery search: nights from check-in up to (not including) check-out.
  // Booked nights only warn — this is an enquiry, the guest may still send it.
  const bookedClash = property && inquiryForm.checkInDate && inquiryForm.checkOutDate > inquiryForm.checkInDate
    ? stayNights(inquiryForm.checkInDate, inquiryForm.checkOutDate).filter(n => property.bookedDates.includes(n))
    : []
  const fmtDay = (k: string) => new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

  // Set the selected property title when component loads or property changes
  useEffect(() => {
    if (property) {
      // one hotel: the enquiry is for the hotel (brand name), the room goes in its own field
      setInquiryForm(prev => ({ ...prev, selectedProperty: room ? site.name : property?.title }))
    }
  }, [property, room, site.name])

  const handleInquiryChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setInquiryForm(prev => {
      const next = { ...prev, [name]: value }
      // a check-out that is no longer after the new check-in is cleared (same as the Gallery search)
      if (name === 'checkInDate' && next.checkOutDate && next.checkOutDate <= value) next.checkOutDate = ''
      return next
    })
    const key = ({ fullName: 'fullName', phoneNumber: 'phoneNumber', email: 'email', checkInDate: 'checkInDate', checkOutDate: 'checkOutDate' } as Record<string, string>)[name]
    if (key && fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: '' }))
    if (sendFailed) setSendFailed(false)
  }

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting.current) return // already sending: ignore double / triple clicks

    // Validate (inline messages, first invalid field gets focus)
    const errs: Record<string, string> = {}
    const name = inquiryForm.fullName.trim()
    const email = inquiryForm.email.trim()
    const phone = validPhone(inquiryForm.phoneNumber)
    if (!name) errs.fullName = t('err_name_room')
    if (!inquiryForm.phoneNumber.trim()) errs.phoneNumber = t('err_phone_required')
    else if (!phone) errs.phoneNumber = t('err_phone_invalid')
    if (!email) errs.email = t('err_email_required')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = t('err_email_invalid')
    if (!inquiryForm.checkInDate) errs.checkInDate = t('err_checkin_required')
    else if (inquiryForm.checkInDate < today) errs.checkInDate = t('err_checkin_past')
    if (!inquiryForm.checkOutDate) errs.checkOutDate = t('err_checkout_required')
    else if (inquiryForm.checkInDate && inquiryForm.checkOutDate <= inquiryForm.checkInDate) errs.checkOutDate = t('err_checkout_order')
    setFieldErrors(errs)
    const firstInvalid = ['fullName', 'phoneNumber', 'email', 'checkInDate', 'checkOutDate'].find(k => errs[k])
    if (firstInvalid) {
      const el = document.getElementById(`enquiry-${firstInvalid}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.focus({ preventScroll: true })
      return
    }

    submitting.current = true
    setIsSubmitting(true)
    setSendFailed(false)

    // The enquiry is stored in the admin panel AND emailed (web3forms), both at once.
    // It counts as sent when at least one of the two worked; the error shows only if both failed.
    const [saved, emailed] = await Promise.all([
      saveEnquiry({ source: 'property', propertyId, propertyTitle: inquiryForm.selectedProperty, roomType: room?.name, name, phone: phone ?? '', email, guests: inquiryForm.numberOfGuests, rooms: inquiryForm.numberOfRooms, checkIn: inquiryForm.checkInDate, checkOut: inquiryForm.checkOutDate, message: inquiryForm.message }),
      sendEnquiryEmail({
        selectedProperty: inquiryForm.selectedProperty,
        ...(rooms.length ? { roomCategory: room ? `${room.name.trim()}${perNight(room.price) ? ` (${perNight(room.price)})` : ''}` : 'Any room type' } : {}),
        name,
        phone: phone ?? '',
        email,
        numberOfGuests: inquiryForm.numberOfGuests,
        numberOfRooms: inquiryForm.numberOfRooms || 'Not selected',
        checkInDate: inquiryForm.checkInDate,
        checkOutDate: inquiryForm.checkOutDate,
        message: inquiryForm.message || 'No additional message',
      }),
    ])

    if (saved || emailed) {
      setShowSuccessModal(true)
      setInquiryForm(prev => ({ 
        ...prev,
        fullName: '', 
        phoneNumber: '', 
        email: '', 
        numberOfGuests: '', 
        numberOfRooms: '', 
        checkInDate: '', 
        checkOutDate: '', 
        message: '' 
      }))
    } else {
      console.error('Enquiry could not be saved or emailed')
      setSendFailed(true)
    }
    submitting.current = false
    setIsSubmitting(false)
  }

  const openImageModal = (imageUrl: string, index: number) => {
    setSelectedImage(imageUrl)
    setCurrentImageIndex(index)
  }

  const closeImageModal = () => {
    setSelectedImage(null)
  }

  const nextImage = () => {
    const nextIndex = (currentImageIndex + 1) % (property?.images ?? []).length
    setCurrentImageIndex(nextIndex)
    setSelectedImage((property?.images ?? [])[nextIndex])
  }

  const prevImage = () => {
    const prevIndex = currentImageIndex === 0 ? (property?.images ?? []).length - 1 : currentImageIndex - 1
    setCurrentImageIndex(prevIndex)
    setSelectedImage((property?.images ?? [])[prevIndex])
  }

  const nextGridImage = () => {
    const maxIndex = Math.max(0, (property?.images ?? []).length - 4)
    setGridCurrentIndex(prev => Math.min(prev + 1, maxIndex))
  }

  const prevGridImage = () => {
    setGridCurrentIndex(prev => Math.max(prev - 1, 0))
  }

  const getGridImages = () => {
    return (property?.images ?? []).slice(gridCurrentIndex, gridCurrentIndex + 4)
  }

  if (!property) {
    const box: React.CSSProperties = { maxWidth: '520px', margin: '0 auto', padding: '4rem 1.25rem', textAlign: 'center', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: '#374151' }
    const btn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: '44px', padding: '0 1.25rem', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, textDecoration: 'none', cursor: 'pointer', border: '1px solid #111111', background: 'transparent', color: '#111111', fontFamily: 'inherit' }
    // 1) content loaded, but this property is not in it
    if (loaded) {
      return (
        <div style={box}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', marginBottom: '0.5rem' }}>{t('room_notfound_title')}</h2>
          <p style={{ margin: '0 0 1.5rem', lineHeight: 1.6 }}>{t('room_notfound_text')}</p>
          <Link href="/Gallery" style={btn}>{t('room_notfound_button')}</Link>
        </div>
      )
    }
    // 2) content could not be loaded
    if (couldNotLoad) {
      return (
        <div style={box} role="alert">
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937', marginBottom: '0.5rem' }}>{t('room_loadfail_title')}</h2>
          <p style={{ margin: '0 0 1.5rem', lineHeight: 1.6 }}>{t('room_loadfail_text')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'center' }}>
            <button type="button" onClick={() => window.location.reload()} style={{ ...btn, background: '#111111', color: 'white' }}>{t('room_retry')}</button>
            <a href={`tel:${contact.tel}`} style={btn}>{t('room_call', { phone: contact.display })}</a>
            <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" style={{ ...btn, borderColor: '#15803d', color: '#15803d' }}>{t('word_whatsapp')}</a>
          </div>
        </div>
      )
    }
    // 3) still loading
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }} role="status">
        <h2>{t('room_loading')}</h2>
      </div>
    )
  }

  return (
    <div className="pd-page" style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 0.5rem', paddingTop: '0' }}>
      <style dangerouslySetInnerHTML={{ __html: PD_CSS }} />
      {/* Details screen header */}

      {/* <div style={{
        textAlign: 'center',
        marginBottom: '2rem',
        paddingTop: '2rem'
      }}>
        <h2 style={{
          fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
          fontWeight: '600',
          color: '#111827',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        }}>
          Details screen
        </h2>
      </div> */}

      {/* Top banner: the room's photo behind a dark shade, with the back link, title and facts */}
      <div className="pd-banner">
        <div className="pd-banner-bg" style={{ backgroundImage: `url("${(room?.images ?? []).find(Boolean) || property.coverImage || property.images?.[0] || ''}")` }} />
      {/* Back Button */}
      
      <div style={{ marginBottom: '1rem', marginTop: '0', paddingTop: '1rem' }}>
        {/* a real link (not history.back): opened from a shared link it must stay on this site */}
        <Link className="pd-back"
          href="/Gallery"
          style={{
            display: 'inline-flex',
            textDecoration: 'none',
            alignItems: 'center',
            gap: '0.3rem',
            background: 'transparent',
            border: '1px solid #111111',
            borderRadius: '6px',
            padding: '0.4rem 0.8rem',
            color: '#111111',
            fontSize: '0.75rem',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            fontFamily: 'sans-serif'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = '#111111';
            e.currentTarget.style.color = 'white';
            e.currentTarget.style.transform = 'translateX(-2px)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#111111';
            e.currentTarget.style.transform = 'translateX(0)';
          }}
        >
          <svg
            aria-hidden="true"
            width="12"
            height="8"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          {t('room_back')}
        </Link>

      
      </div>

      {/* Property Header Section */}
      <div style={{ marginBottom: '2rem' }}>
        {/* Property Title */}
        <h1 style={{
          fontSize: 'clamp(1.5rem, 4vw, 2rem)',
          fontWeight: '700',
          color: '#1f2937',
          marginBottom: '0.75rem',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          lineHeight: '1.2'
        }}>
          {property.title}
        </h1>

        {/* Location (not on a room page) */}
        <div style={{
          display: room ? 'none' : 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          color: '#6b7280',
          fontSize: '0.95rem',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        }}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          {property.location}
        </div>

        {!room && <PlatformBadges property={property} title={property.title} style={{ marginBottom: '1rem' }} />}

        {/* Feature Tags */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center'
        }}>
          {/* Room page: the room's own facts */}
          {room && (
            <>
              {[...(room.features ?? []), room.guests, room.bed, room.size].map(x => (x ?? '').trim()).filter(Boolean).map((x, k) => (
                <div key={k} data-room-fact style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: '#f3f4f6', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>{x}</div>
              ))}
              {perNight(room.price) && <div data-room-price style={{ ...{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: '#f3f4f6', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }, background: '#dbeafe', color: '#1e40af', fontWeight: 600 }}>{perNight(room.price)}</div>}
            </>
          )}
          {!room && (
            <>
          {/* Room types tag */}
          {rooms.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: '#fbf3e2',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#7c4a03',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="3" x2="9" y2="21"></line>
            </svg>
            {rooms.length === 1 ? rooms[0].name.trim() : t('room_types_count', { count: rooms.length })}
          </div>
          )}

          {/* Bedrooms Tag */}
          {property.bedrooms > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: '#f3f4f6',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#374151',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="3" x2="9" y2="21"></line>
            </svg>
            {t(rooms.length ? 'room_tag_rooms' : 'room_tag_bedrooms', { count: property.bedrooms })}
          </div>
          )}

          {/* Bathrooms Tag */}
          {property.bathrooms > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: '#f3f4f6',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#374151',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="3" x2="9" y2="21"></line>
              <line x1="3" y1="9" x2="21" y2="9"></line>
            </svg>
            {t('room_tag_bathrooms', { count: property.bathrooms })}
          </div>
          )}

          {/* Swimming Pool Tag (if in amenities) */}
          {(property.showPool ?? property.amenities.some(a => a.toLowerCase().includes('pool'))) && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              background: '#f3f4f6',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: '#374151',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              {property.poolLabel || 'Swimming Pool'}
            </div>
          )}

          {/* Guests Tag */}
          {(property.guests ?? '').trim() && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: '#f3f4f6',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#374151',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            {property.guests}
          </div>
          )}

          {/* Price Tag */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: '#dbeafe',
            borderRadius: '8px',
            fontSize: '0.875rem',
            color: '#1e40af',
            fontWeight: '600',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            {roomPriceLabel(property) || `${property.price}/night`}
          </div>
            </>
          )}
        </div>
      </div>

      </div>

      {/* Image Gallery - New Layout matching the image */}
      <div style={{ marginBottom: '2rem', position: 'relative' }}>
        {/* Desktop Layout */}
        <div 
          className="image-gallery-container desktop-gallery"
          style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr',
            gap: '0.75rem',
            height: '500px',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
          }}>
          {/* Main Large Image - Left Side */}
          <div
            onClick={() => openImageModal(property.images[0], 0)}
            style={{
              position: 'relative',
              height: '100%',
              cursor: 'pointer',
              transition: 'transform 0.3s ease',
              borderRadius: '12px 0 0 12px',
              overflow: 'hidden',
              background: property.noPhoto ? '#ffffff' : '#f8f8f8'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            <img
              src={property.images[0]}
              alt="Main property image"
              style={{
                width: '100%',
                height: '100%',
                objectFit: property.noPhoto ? 'contain' : 'cover',
                objectPosition: 'center'
              }}
            />
          </div>

          {/* Right Side - Two Images Stacked */}
          <div style={{
            display: 'grid',
            gridTemplateRows: '1fr 1fr',
            gap: '0.75rem',
            height: '100%',
            minHeight: '0'
          }}>
            {/* Top Right Image */}
            {property.images[1] && (
              <div
                onClick={() => openImageModal(property.images[1], 1)}
                style={{
                  position: 'relative',
                  height: '100%',
                  cursor: 'pointer',
                  transition: 'transform 0.3s ease',
                  borderRadius: '0 12px 0 0',
                  overflow: 'hidden',
                  background: '#f8f8f8'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
              >
                <img
                  src={property.images[1]}
                  alt="Property image 2"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center'
                  }}
                />
              </div>
            )}

            {/* Bottom Right Image with +3 More overlay */}
            {property.images[2] && (
              <div
                onClick={() => openImageModal(property.images[2], 2)}
                style={{
                  position: 'relative',
                  height: '100%',
                  minHeight: '200px',
                  cursor: 'pointer',
                  transition: 'transform 0.3s ease',
                  borderRadius: '0 0 12px 0',
                  overflow: 'hidden',
                  background: '#f8f8f8'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
              >
                <img
                  src={property.images[2]}
                  alt="Property image 3"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center'
                  }}
                />
                
                {/* +3 More Overlay */}
                {property.images.length > 3 && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    textAlign: 'center',
                    zIndex: 5
                  }}>
                    <div style={{
                      fontSize: '1.5rem',
                      fontWeight: 'bold',
                      marginBottom: '1rem'
                    }}>
                      {t('room_more_photos', { count: property.images.length - 3 })}
                    </div>
                  </div>
                )}
                
                {/* View photos button in corner */}
                {property.images.length > 3 && (
                  <button className="pd-viewphotos"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImageIndex(0);
                      setSelectedImage(property.images[0]);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: '12px',
                      right: '12px',
                      background: 'white',
                      color: '#333',
                      border: 'none',
                      padding: '0.5rem 1rem',
                      borderRadius: '6px',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                      zIndex: 20
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = '#f0f0f0';
                      e.currentTarget.style.transform = 'scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = 'white';
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.2)';
                    }}
                  >
                    {t('room_view_photos')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Layout */}
        <div 
          className="mobile-gallery"
          style={{
            display: 'none',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
          }}>
          {/* Large Top Image */}
          <div
            onClick={() => openImageModal(property.images[0], 0)}
            style={{
              position: 'relative',
              width: '100%',
              height: '320px',
              cursor: 'pointer',
              transition: 'transform 0.3s ease',
              borderRadius: '12px 12px 0 0',
              overflow: 'hidden',
              background: property.noPhoto ? '#ffffff' : '#f8f8f8',
              marginBottom: '0.75rem'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            <img
              src={property.images[0]}
              alt="Main property image"
              style={{
                width: '100%',
                height: '100%',
                objectFit: property.noPhoto ? 'contain' : 'cover',
                objectPosition: 'center'
              }}
            />
          </div>

          {/* Two Smaller Images Side by Side */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.75rem',
            height: '200px'
          }}>
            {/* Left Small Image */}
            {property.images[1] && (
              <div
                onClick={() => openImageModal(property.images[1], 1)}
                style={{
                  position: 'relative',
                  height: '100%',
                  cursor: 'pointer',
                  transition: 'transform 0.3s ease',
                  borderRadius: '0 0 0 12px',
                  overflow: 'hidden',
                  background: '#f8f8f8'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
              >
                <img
                  src={property.images[1]}
                  alt="Property image 2"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center'
                  }}
                />
              </div>
            )}

            {/* Right Small Image with Overlay */}
            {property.images[2] && (
              <div
                onClick={() => openImageModal(property.images[2], 2)}
                style={{
                  position: 'relative',
                  height: '100%',
                  cursor: 'pointer',
                  transition: 'transform 0.3s ease',
                  borderRadius: '0 0 12px 0',
                  overflow: 'hidden',
                  background: '#f8f8f8'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'scale(1.02)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'scale(1)'
                }}
              >
                <img
                  src={property.images[2]}
                  alt="Property image 3"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center'
                  }}
                />
                
                {/* +3 More Overlay */}
                {property.images.length > 3 && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    textAlign: 'center',
                    zIndex: 5
                  }}>
                    <div style={{
                      fontSize: '1.2rem',
                      fontWeight: 'bold',
                      marginBottom: '0.75rem'
                    }}>
                      {t('room_more_photos', { count: property.images.length - 3 })}
                    </div>
                  </div>
                )}
                
                {/* View photos button */}
                {property.images.length > 3 && (
                  <button className="pd-viewphotos"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentImageIndex(0);
                      setSelectedImage(property.images[0]);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      right: '8px',
                      background: 'white',
                      color: '#333',
                      border: 'none',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.3s ease',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
                      zIndex: 20
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = '#f0f0f0';
                      e.currentTarget.style.transform = 'scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = 'white';
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.2)';
                    }}
                  >
                    {t('room_view_photos')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content with Sidebar - Starting from About This Venue */}
      <div 
        className="property-layout"
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: '3rem',
          alignItems: 'start'
        }}>
        {/* Main Content Area */}
        <div>

          {/* About This Venue Section */}
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
            border: '1px solid #f0f0f0',
            marginBottom: '2rem'
          }}>
            <h2 style={{
              fontSize: '1.8rem',
              color: '#333',
              marginBottom: '1.5rem',
              fontWeight: '600',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {t(room ? 'room_about' : 'room_about_property')}
            </h2>
            <p style={{
              fontSize: '1rem',
              lineHeight: '1.7',
              color: '#666',
              marginBottom: 0,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {property.description}
            </p>
          </div>

          {/* Room categories: one = single block, several = pick one */}

          {/* Amenities & Features Section */}
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
            border: '1px solid #f0f0f0',
            marginBottom: '2rem'
          }}>
            <h2 style={{
              fontSize: '1.8rem',
              color: '#333',
              marginBottom: '1.5rem',
              fontWeight: '600',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {t('room_amenities')}
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1rem'
            }}>
              {property.amenities.map((amenity, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    fontSize: '0.95rem',
                    color: '#333',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  <div style={{
                    color: '#10B981',
                    fontSize: '1.2rem'
                  }}>
                    ✓
                  </div>
                  {amenity}
                </div>
              ))}
            </div>
          </div>

          {/* House Rules Section */}
          {(property.houseRules ?? []).length > 0 && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
            border: '1px solid #f0f0f0',
            marginBottom: '2rem'
          }}>
            <h2 style={{
              fontSize: '1.8rem',
              color: '#333',
              marginBottom: '1.5rem',
              fontWeight: '600',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {t('room_rules')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(property.houseRules ?? []).map((rule, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.95rem', color: '#666', lineHeight: 1.5, textTransform: 'none', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                  <div style={{ color: '#EF4444', fontSize: '1rem' }}>•</div>
                  {rule}
                </div>
              ))}
            </div>
          </div>
          )}

          {/* Availability calendar removed; the map shows on the hotel page only (it is on the Contact Us page too) */}
          {room ? null : (
          <div className="avail-map-row">
            <div style={{ background: 'white', borderRadius: '12px', padding: '2rem', boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)', border: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', textTransform: 'none' }}>
              <h2 style={{ fontSize: '1.8rem', color: '#333', margin: '0 0 0.5rem', fontWeight: 600, fontFamily: 'inherit' }}>{t('room_location_title')}</h2>
              <p style={{ color: '#666', margin: '0 0 1rem', fontSize: '0.95rem' }}>📍 {property.location || t('room_location_none')}</p>
              {(property.mapQuery || property.location) ? (
                <>
                  <iframe title="Map" src={`https://www.google.com/maps?q=${encodeURIComponent(property.mapQuery || property.location)}&output=embed`}
                    style={{ width: '100%', flex: 1, minHeight: 260, border: 0, borderRadius: 10 }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.mapQuery || property.location)}`} target="_blank" rel="noopener noreferrer"
                    style={{ marginTop: 12, fontSize: '0.9rem', color: '#1a73e8', textDecoration: 'none', fontWeight: 500 }}>{t('loc_open_maps')}</a>
                </>
              ) : <div style={{ flex: 1, minHeight: 200, borderRadius: 10, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '0.9rem' }}>{t('room_map_soon')}</div>}
            </div>
          </div>
          )}
          <style>{`
            @media (max-width: 768px) {
              .pd-back { min-height: 44px !important; padding: 0 16px !important; font-size: 0.9rem !important; border-radius: 999px !important; }
              .pd-viewphotos { min-height: 40px !important; padding: 0 14px !important; font-size: 0.85rem !important; }
              #enquiry { scroll-margin-top: 16px; }
            }
            .avail-map-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; margin-bottom: 2rem; align-items: stretch; }
            @media (max-width: 900px) { .avail-map-row { grid-template-columns: 1fr; } }
          `}</style>

          {/* FAQs Section */}
          {property.faqs && property.faqs.length > 0 && (
            <div style={{
              background: 'white',
              borderRadius: '12px',
              padding: '2rem',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
              border: '1px solid #f0f0f0',
              marginBottom: '2rem'
            }}>
              <h2 style={{
                fontSize: '1.8rem',
                color: '#333',
                marginBottom: '1.5rem',
                fontWeight: '600',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {t('room_faqs')}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {property.faqs.map((faq, index) => (
                  <FAQItem key={index} question={faq.question} answer={faq.answer} />
                ))}
              </div>
            </div>
          )}

          {/* Nearby Areas & Attractions Section */}
          {/* <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
            border: '1px solid #f0f0f0',
            marginBottom: '2rem'
          }}>
            <h2 style={{
              fontSize: '1.8rem',
              color: '#333',
              marginBottom: '1.5rem',
              fontWeight: '600',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
           
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.95rem',
                color: '#666',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <div style={{ color: '#EF4444', fontSize: '1rem' }}>📍</div>
                Okhla Bird Sanctuary Metro Station
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.95rem',
                color: '#666',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <div style={{ color: '#EF4444', fontSize: '1rem' }}>📍</div>
                Advant Navis Business Park Noida Sector 137
              </div>
            </div>
          </div> */}

        </div>

        {/* Sidebar - Send Inquiry Form */}
        <div 
          id="enquiry"
          className="sticky-sidebar"
          style={{
            position: 'sticky',
            top: '2rem'
          }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e0e0e0'
          }}>
            <h3 style={{
              fontSize: '1.5rem',
              color: '#333',
              marginBottom: '0.5rem',
              fontWeight: '600',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {content?.contact?.formTitle ?? 'Send Us a Message'}
            </h3>
            <p style={{
              fontSize: '0.9rem',
              color: '#666',
              marginBottom: '1.5rem',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {content?.contact?.formSubtitle ?? "We'd love to hear from you"}
            </p>

            {/* Selected Property Info */}
            <div style={{
              background: '#f8f9fa',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                fontSize: '0.8rem',
                color: '#666',
                marginBottom: '0.25rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {t('room_selected_badge')}
              </div>
              <div style={{
                fontSize: '0.95rem',
                fontWeight: '600',
                color: '#333',
                marginBottom: '0.25rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {room ? site.name : property.title}
              </div>
              <div style={{
                fontSize: '0.85rem',
                color: '#666',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {room ? '' : property.location}
              </div>
              {room && (
                <div data-selected-room style={{ marginTop: '0.6rem', paddingTop: '0.6rem', borderTop: '1px solid #e5e7eb', fontSize: '0.9rem', color: '#333', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                  🛏️ <b>{room.name}</b>{perNight(room.price) ? <span style={{ color: '#1e40af', fontWeight: 600 }}> · {perNight(room.price)}</span> : null}
                </div>
              )}
            </div>

            <form onSubmit={handleInquirySubmit} noValidate aria-busy={isSubmitting} style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              {/* one room (or none): shown read-only. Several rooms: the "Selected Room" picker below, already on the room the guest clicked */}
              {rooms.length <= 1 && (
              <div>
                <label htmlFor="enquiry-selectedProperty" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t(room ? 'room_selected_room' : 'room_selected_property')}</label>
                <input
                  id="enquiry-selectedProperty"
                  type="text"
                  name="selectedProperty"
                  value={room ? roomTitle(room.name) : inquiryForm.selectedProperty}
                  readOnly
                  disabled
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    background: '#f5f5f5',
                    color: '#666',
                    cursor: 'not-allowed'
                  }}
                />
              </div>
              )}

              {rooms.length > 1 && (
                <div>
                  <label htmlFor="enquiry-roomType" style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '500',
                    color: '#333',
                    marginBottom: '0.5rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>{t('room_selected_room')}</label>
                  <select
                    id="enquiry-roomType"
                    name="roomType"
                    value={room ? room.id : ''}
                    onChange={e => { setPickedRoom(e.target.value); if (sendFailed) setSendFailed(false) }}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #d0d0d0',
                      borderRadius: '6px',
                      fontSize: '0.9rem',
                      background: 'white',
                      color: '#333',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}
                  >
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.name.trim()}{perNight(r.price) ? ` — ${perNight(r.price)}` : ''}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="enquiry-fullName" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_name')} *</label>
                <input
                  id="enquiry-fullName"
                  type="text"
                  name="fullName"
                  aria-invalid={!!fieldErrors.fullName}
                  aria-describedby={fieldErrors.fullName ? 'enquiry-fullName-error' : undefined}
                  value={inquiryForm.fullName}
                  onChange={handleInquiryChange}
                  required
                  placeholder={t('form_name_placeholder')}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
                {fieldErrors.fullName && (
                  <div id="enquiry-fullName-error" role="alert" style={errorText}>{fieldErrors.fullName}</div>
                )}
              </div>

              <div>
                <label htmlFor="enquiry-phoneNumber" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_phone')} *</label>
                <input
                  id="enquiry-phoneNumber"
                  type="tel"
                  name="phoneNumber"
                  aria-invalid={!!fieldErrors.phoneNumber}
                  aria-describedby={fieldErrors.phoneNumber ? 'enquiry-phoneNumber-error' : undefined}
                  value={inquiryForm.phoneNumber}
                  onChange={handleInquiryChange}
                  required
                  placeholder={t('form_phone_placeholder')}
                  maxLength={16}
                  inputMode="tel"
                  autoComplete="tel"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
                {fieldErrors.phoneNumber && (
                  <div id="enquiry-phoneNumber-error" role="alert" style={errorText}>{fieldErrors.phoneNumber}</div>
                )}
              </div>

              <div>
                <label htmlFor="enquiry-email" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_email')} *</label>
                <input
                  id="enquiry-email"
                  type="email"
                  name="email"
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={fieldErrors.email ? 'enquiry-email-error' : undefined}
                  value={inquiryForm.email}
                  onChange={handleInquiryChange}
                  required
                  placeholder={t('form_email_placeholder')}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
                {fieldErrors.email && (
                  <div id="enquiry-email-error" role="alert" style={errorText}>{fieldErrors.email}</div>
                )}
              </div>

              <div>
                <label htmlFor="enquiry-numberOfGuests" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_guests')}</label>
                <select
                  id="enquiry-numberOfGuests"
                  name="numberOfGuests"
                  value={inquiryForm.numberOfGuests}
                  onChange={handleInquiryChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    color: inquiryForm.numberOfGuests ? '#333' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  <option value="">{t('form_guests_placeholder')}</option>
                  {guestOptions.map(g => <option key={g} value={g}>{guestLabel(g)}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="enquiry-numberOfRooms" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_rooms')}</label>
                <select
                  id="enquiry-numberOfRooms"
                  name="numberOfRooms"
                  value={inquiryForm.numberOfRooms}
                  onChange={handleInquiryChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    color: inquiryForm.numberOfRooms ? '#333' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  <option value="">{t('form_rooms_placeholder')}</option>
                  {roomOptions.map(g => <option key={g} value={g}>{roomLabel(g)}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="enquiry-checkInDate" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_checkin')} *</label>
                <input
                  id="enquiry-checkInDate"
                  type="date"
                  name="checkInDate"
                  aria-invalid={!!fieldErrors.checkInDate}
                  aria-describedby={fieldErrors.checkInDate ? 'enquiry-checkInDate-error' : undefined}
                  value={inquiryForm.checkInDate}
                  onChange={handleInquiryChange}
                  required
                  placeholder="dd/mm/yyyy"
                  min={today}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
                {fieldErrors.checkInDate && (
                  <div id="enquiry-checkInDate-error" role="alert" style={errorText}>{fieldErrors.checkInDate}</div>
                )}
              </div>

              <div>
                <label htmlFor="enquiry-checkOutDate" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_checkout')} *</label>
                <input
                  id="enquiry-checkOutDate"
                  type="date"
                  name="checkOutDate"
                  aria-invalid={!!fieldErrors.checkOutDate}
                  aria-describedby={fieldErrors.checkOutDate ? 'enquiry-checkOutDate-error' : undefined}
                  value={inquiryForm.checkOutDate}
                  onChange={handleInquiryChange}
                  required
                  placeholder="dd/mm/yyyy"
                  min={inquiryForm.checkInDate ? nextDay(inquiryForm.checkInDate) : nextDay(today)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
                {fieldErrors.checkOutDate && (
                  <div id="enquiry-checkOutDate-error" role="alert" style={errorText}>{fieldErrors.checkOutDate}</div>
                )}
                {bookedClash.length > 0 && (
                  <div role="status" style={{ ...errorText, color: '#92400e', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '0.5rem 0.75rem' }}>
                    {t('room_dates_clash', { dates: bookedClash.slice(0, 4).map(fmtDay).join(', ') + (bookedClash.length > 4 ? ` +${bookedClash.length - 4} more` : '') })}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="enquiry-message" style={{
                  display: 'block',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  color: '#333',
                  marginBottom: '0.5rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{t('form_message')}</label>
                <textarea
                  id="enquiry-message"
                  name="message"
                  value={inquiryForm.message}
                  onChange={handleInquiryChange}
                  rows={4}
                  placeholder={t('room_message_placeholder')}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d0d0d0',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    resize: 'vertical',
                    minHeight: '80px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                />
              </div>

              {sendFailed && (
                <div role="alert" style={{ ...errorText, marginTop: 0, lineHeight: 1.5 }}>
                  {fillNodes(t('send_failed'), {
                    phone: <a href={`tel:${contact.tel}`} style={{ color: '#b91c1c', fontWeight: 600, whiteSpace: 'nowrap' }}>{contact.display}</a>,
                    whatsapp: <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" style={{ color: '#b91c1c', fontWeight: 600 }}>{t('send_failed_whatsapp')}</a>,
                  })}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  background: isSubmitting ? '#9aa39d' : '#1f3a2c',
                  color: 'white',
                  padding: '0.875rem 1.5rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
                onMouseOver={(e) => {
                  if (!isSubmitting) e.currentTarget.style.background = '#2D3748'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = isSubmitting ? '#9aa39d' : '#1f3a2c'
                }}
              >
                {isSubmitting ? t('room_sending') : (content?.contact?.buttonText ?? 'Send Us a Message')}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal 
          imageSrc={selectedImage} 
          onClose={closeImageModal}
          onNext={nextImage}
          onPrev={prevImage}
          currentIndex={currentImageIndex}
          totalImages={property.images.length}
        />
      )}

      {/* Success Modal */}
      <SuccessModal 
        isOpen={showSuccessModal} 
        onClose={() => setShowSuccessModal(false)} 
      />
      
      {/* Responsive Design */}
      <style jsx>{`
        /* Hide mobile gallery by default */
        .mobile-gallery {
          display: none !important;
        }
        
        /* Show desktop gallery by default */
        .desktop-gallery {
          display: grid !important;
        }
        
        @media (max-width: 1024px) {
          .property-layout {
            grid-template-columns: 1fr !important;
            gap: 2rem !important;
          }
          
          .sticky-sidebar {
            position: relative !important;
            top: auto !important;
          }
        }
        
        @media (max-width: 768px) {
          .property-layout {
            grid-template-columns: 1fr !important;
            gap: 2rem !important;
          }
          
          .sticky-sidebar {
            position: relative !important;
            top: auto !important;
          }
          
          /* Hide desktop gallery on mobile */
          .desktop-gallery {
            display: none !important;
          }
          
          /* Show mobile gallery on mobile */
          .mobile-gallery {
            display: block !important;
          }
          
          .image-grid {
            grid-template-columns: 1fr !important;
            height: 300px !important;
          }
        }
        
        @media (min-width: 769px) and (max-width: 1200px) {
          .desktop-gallery {
            height: 450px !important;
          }
        }
        
        @media (min-width: 1201px) {
          .desktop-gallery {
            height: 500px !important;
          }
        }
      `}</style>
    </div>
  )
}

// Look of the room page, in the site's colours (green, gold, ivory). Inline styles above are overridden here.
const PD_CSS = `
.pd-page{max-width:1240px!important;padding:0 1rem 1rem!important;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
.pd-banner{position:relative;isolation:isolate;overflow:hidden;margin:1rem 0 1.6rem;border-radius:20px;padding:clamp(1.4rem,4vw,2.6rem) clamp(1.2rem,4vw,3rem) clamp(1.6rem,4vw,2.8rem);
  background:#141a16;box-shadow:0 20px 44px -24px rgba(20,26,22,.7);animation:pd-up .42s cubic-bezier(.2,.8,.2,1) both}
.pd-banner-bg{position:absolute;inset:0;z-index:-2;background-size:cover;background-position:center;transform:scale(1.05);animation:pd-zoom 8.4s ease-out both}
.pd-banner::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(14,20,16,.92),rgba(20,32,25,.75) 55%,rgba(20,32,25,.45))}
.pd-banner>div:nth-of-type(2){padding-top:0!important;margin-bottom:1.4rem!important}
.pd-banner .pd-back{color:#e2c79d!important;border-color:rgba(226,199,157,.55)!important;font-size:.85rem!important;padding:.5rem 1rem!important;border-radius:999px!important;background:rgba(255,255,255,.06)!important}
.pd-banner .pd-back:hover{background:#e2c79d!important;color:#141a16!important}
.pd-banner>div:last-child{margin-bottom:0!important}
.pd-banner h1{color:#fff!important;font-size:clamp(2rem,4.6vw,3.2rem)!important;font-weight:800!important;letter-spacing:-.01em;margin-bottom:1.1rem!important;text-shadow:0 4px 20px rgba(0,0,0,.35)}
.pd-banner h1::before{content:"Shiv-Aura · Room";display:block;margin-bottom:.6rem;color:#e2c79d;font-size:.78rem;font-weight:700;letter-spacing:.24em;text-transform:uppercase;text-shadow:none}
.pd-banner [data-room-fact],.pd-banner h1~div>div{background:rgba(255,255,255,.1)!important;color:#fff!important;border:1px solid rgba(255,255,255,.22);border-radius:999px!important;backdrop-filter:blur(6px);font-weight:600}
.pd-banner [data-room-price]{background:linear-gradient(135deg,#d9bb8c,#b8935f)!important;color:#141a16!important;border:0;font-weight:800!important}

/* photos */
.pd-page .image-gallery-container,.pd-page .mobile-gallery{border-radius:18px!important;box-shadow:0 18px 40px -22px rgba(31,58,44,.5)!important}

/* content cards */
.pd-page .property-layout{gap:2rem!important}
.pd-page .property-layout>div:first-child>div,.pd-page .avail-map-row>div{background:#fff!important;border:1px solid #e6dccb!important;border-radius:16px!important;box-shadow:0 10px 30px -20px rgba(31,58,44,.35)!important;transition:transform .18s,box-shadow .18s}
.pd-page .property-layout>div:first-child>div:hover{box-shadow:0 18px 36px -20px rgba(31,58,44,.45)!important}
.pd-page .property-layout h2{color:#1f3a2c!important;font-weight:800!important;font-family:inherit!important;text-transform:none!important}
.pd-page .property-layout h2::after{content:"";display:block;width:48px;height:3px;border-radius:3px;background:#c9a46e;margin-top:.6rem}
.pd-page .property-layout p,.pd-page .property-layout li{color:#4b4338}

/* booking form */
.pd-page #enquiry{background:#fff!important;border:1px solid #e6dccb!important;border-top:4px solid #c9a46e!important;border-radius:16px!important;box-shadow:0 20px 44px -24px rgba(31,58,44,.45)!important}
.pd-page #enquiry h3{color:#1f3a2c!important;font-weight:800!important}
.pd-page #enquiry input,.pd-page #enquiry select,.pd-page #enquiry textarea{background:#fbf8f3!important;border-color:#e6dccb!important;border-radius:10px!important}
.pd-page #enquiry input:focus,.pd-page #enquiry select:focus,.pd-page #enquiry textarea:focus{border-color:#c9a46e!important;box-shadow:0 0 0 3px rgba(201,164,110,.2)!important;outline:none}
.pd-page #enquiry button[type=submit]{background:linear-gradient(135deg,#d9bb8c,#b8935f)!important;color:#141a16!important;border-radius:10px!important;font-weight:800!important;min-height:50px;box-shadow:0 10px 24px -12px rgba(185,147,95,.9)!important;transition:filter .15s,transform .15s}
.pd-page #enquiry button[type=submit]:hover{filter:brightness(1.06);transform:translateY(-2px)}
.pd-page #enquiry button[type=submit]:disabled{filter:grayscale(.5);opacity:.75}

@keyframes pd-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes pd-zoom{from{transform:scale(1.15)}to{transform:scale(1.05)}}
@media (max-width:768px){.pd-banner{border-radius:16px;margin-top:.6rem}.pd-page{padding:0 .6rem 1rem!important}}
@media (prefers-reduced-motion:reduce){.pd-banner,.pd-banner-bg{animation:none!important}}
`
