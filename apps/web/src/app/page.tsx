'use client';

import { Unbounded } from 'next/font/google';
import './home.css';
import { useRouter } from 'next/navigation';
import { FeaturedStylists } from '@/components/home/FeaturedStylists';
import { FinalCTA } from '@/components/home/FinalCTA';
import { HeroSection } from '@/components/home/HeroSection';
import {
  PopularNearbySalonsSection,
  PopularServicesSection,
  SpecialOffersSection,
} from '@/components/home/HomeDynamicSections';
import { HowItWorks } from '@/components/home/HowItWorks';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { StyleExplorer } from '@/components/home/StyleExplorer';
import { Testimonials } from '@/components/home/Testimonials';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { HAIRSTYLES, HairstyleItem } from '@/data/showcase-data';

const display = Unbounded({ subsets: ['latin'], variable: '--font-display' });

export default function HomePage() {
  const router = useRouter();

  const handleSelectStyle = (style: HairstyleItem) => {
    router.push(`/salons?search=${encodeURIComponent(style.name)}`);
  };

  return (
    <div className={`${display.variable} home flex min-h-screen flex-col bg-canvas text-ink`}>
      <Navbar />

      <main className="flex-1">
        {/* Hero with Search, Geolocation & CTAs */}
        <HeroSection />

        {/* 1. Popular salons near you (Live DB) */}
        <PopularNearbySalonsSection />

        {/* 2. Trending hairstyles */}
        <StyleExplorer
          selectedStyleId={HAIRSTYLES[0].id}
          onSelectStyle={handleSelectStyle}
        />

        {/* 3. Popular salon services (Live DB) */}
        <PopularServicesSection />

        {/* 4. Top-rated stylists */}
        <FeaturedStylists />

        {/* 5. How StyleHub works */}
        <HowItWorks />

        {/* 6. Customer testimonials */}
        <Testimonials />

        {/* 7. Special offers */}
        <SpecialOffersSection />

        {/* 8. Featured salon products */}
        <ProductShowcase />

        {/* Final CTA */}
        <FinalCTA />
      </main>

      {/* 9. Footer */}
      <Footer showWordmark />
    </div>
  );
}
