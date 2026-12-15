'use client';

import { ArrowRight, Building2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { MagneticButton } from '@/components/animations/MagneticButton';
import { Reveal } from '@/components/animations/Reveal';
import { Button } from '@/components/ui/button';

export function FinalCTA() {
  const scrollToSalons = () => {
    const el = document.getElementById('discover-salons');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative border-t border-white/10 bg-[#08090D] px-4 py-24 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] border border-[#C9A46A]/30 bg-gradient-to-br from-[#171A23] via-[#11131A] to-[#08090D] px-6 py-16 text-center shadow-[0_30px_100px_rgba(0,0,0,0.65)] sm:px-14 sm:py-24">
          {/* Ambient golden rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C9A46A]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C9A46A]/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,0.22),transparent_70%)]"
          />

          <div className="relative z-10 mx-auto max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A46A]/35 bg-[#08090D]/70 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-[#E8D4B0]">
              <Sparkles className="h-3.5 w-3.5 text-[#C9A46A]" />
              StyleHub Network
            </div>

            <h2 className="font-heading text-3xl font-semibold uppercase tracking-tight text-[#F8F7F4] sm:text-5xl lg:text-6xl">
              READY FOR YOUR NEXT{' '}
              <span className="font-serif italic font-medium normal-case gold-gradient-text">
                TRANSFORMATION?
              </span>
            </h2>

            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#A5A5AC] sm:text-base">
              Join discerning guests discovering curated salons—or submit your independent studio for verification and team onboarding today.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
              <MagneticButton>
                <Button
                  size="lg"
                  onClick={scrollToSalons}
                  className="rounded-full px-8"
                >
                  Find Your Perfect Salon
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </MagneticButton>

              <MagneticButton>
                <Link href="/register?role=SALON_OWNER">
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full px-8"
                  >
                    <Building2 className="h-4 w-4 text-[#C9A46A]" />
                    Register Your Salon
                  </Button>
                </Link>
              </MagneticButton>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
