import SplitHero from "@/app/components/SplitHero";
import HomeRooms from "@/app/components/HomeRooms";
import TrustedBySection from "@/app/components/TrustedBy";
import ClientReview from '@/app/components/ClientReview';
import Footer from "@/app/components/Footer";
import Navigation from '@/app/components/Navigation'
import { useText } from '@/lib/useContent'


export default function GurgaonHome() {
  const t = useText()
  return (
    <div style={{ margin: 0, padding: 0, backgroundColor: '#f7f3ec' }}>
      <SplitHero />
      <div style={{ marginTop: '2rem', position: 'relative', zIndex: 2 }}>
        {/* the hotel's room categories: Standard, Deluxe, Super Deluxe */}
        <section id="gallery" style={{ padding: '2rem clamp(1rem, 4vw, 2rem)', position: 'relative', zIndex: 10 }}>
          <div className="sa-head"><span className="sa-eyebrow">Stay With Us</span><h2 className="sa-title">{t('home_rooms_title')}</h2></div>
          <HomeRooms view />
        </section>
        <TrustedBySection />
        <ClientReview />
        <Footer />
      </div>
    </div>
  );
}
