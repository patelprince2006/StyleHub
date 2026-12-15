'use client';

import { useState } from 'react';
import { AIStudioSection } from '@/components/home/AIStudioSection';
import { FeaturedStylists } from '@/components/home/FeaturedStylists';
import { FinalCTA } from '@/components/home/FinalCTA';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorks } from '@/components/home/HowItWorks';
import { NearbySalons } from '@/components/home/NearbySalons';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { StyleExplorer } from '@/components/home/StyleExplorer';
import { Testimonials } from '@/components/home/Testimonials';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { HAIRSTYLES, HairstyleItem } from '@/data/showcase-data';

export default function HomePage() {
  const [selectedStyleId, setSelectedStyleId] = useState<string>(HAIRSTYLES[0].id);

  const handleSelectStyle = (style: HairstyleItem) => {
    setSelectedStyleId(style.id);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F8F7F4]">
      <Navbar />

      <main className="flex-1">
        {/* Section 1 – 3D Interactive Salon Hero */}
        <HeroSection />

        {/* Section 2 – Horizontal Hairstyle Discovery */}
        <StyleExplorer
          selectedStyleId={selectedStyleId}
          onSelectStyle={handleSelectStyle}
        />

        {/* Section 3 – AI Hairstyle Studio Preview */}
        <AIStudioSection
          selectedStyleId={selectedStyleId}
          onSelectStyle={handleSelectStyle}
        />

        {/* Section 4 – Discover Nearby Salons */}
        <NearbySalons />

        {/* Section 5 – 4-Step How It Works Journey */}
        <HowItWorks />

        {/* Section 6 – Featured Stylists & Portfolios */}
        <FeaturedStylists />

        {/* Section 7 – Premium Grooming Products */}
        <ProductShowcase />

        {/* Section 8 – Testimonials & Platform Metrics */}
        <Testimonials />

        {/* Section 9 – Final Transformation CTA */}
        <FinalCTA />
      </main>

      {/* Section 10 – Footer */}
      <Footer />
    </div>
  );
}
