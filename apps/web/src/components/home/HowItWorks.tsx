'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { CalendarCheck, Compass, ScanFace, Sparkles } from 'lucide-react';
import { useRef } from 'react';
import { Reveal } from '@/components/animations/Reveal';

const STEPS = [
  {
    number: '01',
    title: 'Discover your style.',
    description:
      'Explore sculpted cuts and test visual silhouettes against facial proportions inside the interactive studio.',
    icon: <ScanFace className="h-5 w-5 text-champagne" />,
    detail: 'Curated lookbook & proportion cues',
  },
  {
    number: '02',
    title: 'Find your perfect salon.',
    description:
      'Browse administrator-verified studios filtered by discipline, hours, distance, and verified craftsmanship.',
    icon: <Compass className="h-5 w-5 text-champagne" />,
    detail: 'Curated & verified studios only',
  },
  {
    number: '03',
    title: 'Book your appointment.',
    description:
      'Lock in your preferred stylist and chair time seamlessly with zero phone tag as Phase 2 booking goes live.',
    icon: <CalendarCheck className="h-5 w-5 text-champagne" />,
    detail: 'Instant scheduling architecture',
  },
  {
    number: '04',
    title: 'Enjoy your new look.',
    description:
      'Step into an elevated hospitality experience with tailored rituals, trusted stylists, and signature aftercare.',
    icon: <Sparkles className="h-5 w-5 text-champagne" />,
    detail: 'Elevated end-to-end grooming',
  },
];

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 80%', 'end 60%'],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="relative overflow-hidden border-t border-line bg-surface py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-champagne">
              The StyleHub Ritual
            </span>
            <h2 className="mt-3 font-heading text-3xl font-semibold text-ink sm:text-5xl">
              Four Effortless Steps to{' '}
              <span className="font-serif italic font-medium text-accent-ink">
                Refined Craft
              </span>
            </h2>
          </div>
        </Reveal>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 top-12 hidden h-px bg-line lg:block"
          >
            <motion.div
              style={{ scaleX: lineScale, transformOrigin: 'left' }}
              className="h-full w-full bg-gradient-to-r from-[#C9A46A] via-[#E8D4B0] to-[#C9A46A]"
            />
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, idx) => (
              <Reveal key={step.number} delay={idx * 0.04}>
                <div className="group relative flex h-full flex-col justify-between rounded-3xl border border-line bg-elevated p-7 transition-all duration-200 hover:-translate-y-1 hover:border-champagne/45">
                  <div>
                    <div className="mb-8 flex items-center justify-between">
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/35 bg-surface shadow-[0_4px_16px_rgba(201,164,106,0.12)] transition-transform group-hover:scale-105">
                        {step.icon}
                      </div>
                      <span className="font-serif text-4xl font-semibold italic text-ink/15 transition-colors group-hover:text-champagne/45">
                        {step.number}
                      </span>
                    </div>

                    <h3 className="font-heading text-xl font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-line pt-4">
                    <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-champagne">
                      {step.detail}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
