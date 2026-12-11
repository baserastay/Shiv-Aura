"use client";

import FloatingHeader from '@/app/components/FloatingHeader'
import ScrollToTopButton from '@/app/components/ScrollToTopButton'
import GurgaonHome from "./GurgaonHome";

export default function HomePage() {
  return (
    <main className="min-h-screen" style={{ margin: 0, padding: 0, backgroundColor: '#f5f1eb' }}>
      {/* Navigation bar */}
      <FloatingHeader />

      {/* Home content */}
      <GurgaonHome />
      
      {/* Scroll to Top Button - appears only when footer is visible */}
      <ScrollToTopButton />
    </main>
  );
}
