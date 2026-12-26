'use client';

import { ArrowRight, Building2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { MagneticButton } from '@/components/animations/MagneticButton';
import { Reveal } from '@/components/animations/Reveal';
import { Button } from '@/components/ui/button';

export function FinalCTA() {
  return (
    <section className="relative border-t border-line bg-canvas px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.25rem] border border-champagne/35 bg-gradient-to-br from-elevated via-surface to-canvas px-6 py-16 text-center shadow-[var(--card-shadow)] sm:px-14 sm:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,0.2),transparent_70%)]"
          />

          <div className="relative z-10 mx-auto max-w-3xl space-y-6">
            <div className="section-label inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-champagne" />
              StyleHub Network
            </div>

            <h2 className="section-title">
              Ready for your next <span className="text-accent-ink">transformation?</span>
            </h2>

            <p className="mx-auto max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Join discerning guests discovering curated salons—or submit your independent studio for verification and team onboarding today.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
              <MagneticButton>
                <Link href="/salons">
                  <Button size="lg" className="rounded-full px-4 text-sm sm:px-8 sm:text-base">
                    Find Your Perfect Salon
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </MagneticButton>

              <MagneticButton>
                <Link href="/register?role=SALON_OWNER">
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-full px-4 text-sm sm:px-8 sm:text-base"
                  >
                    <Building2 className="h-4 w-4 text-champagne" />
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
