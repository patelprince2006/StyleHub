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
      'Explore trending cuts and try hairstyles on your portrait inside the AI Style Studio.',
    icon: <ScanFace className="h-5 w-5 text-champagne" />,
    detail: 'AI lookbook & face-shape guidance',
  },
  {
    number: '02',
    title: 'Find your perfect salon.',
    description:
      'Browse verified studios filtered by service, hours, live distance, and transparent INR pricing.',
    icon: <Compass className="h-5 w-5 text-champagne" />,
    detail: 'Verified local studios',
  },
  {
    number: '03',
    title: 'Book your appointment.',
    description:
      'Reserve your preferred stylist and time slot online in seconds—with instant updates and zero phone tag.',
    icon: <CalendarCheck className="h-5 w-5 text-champagne" />,
    detail: 'Real-time slot booking',
  },
  {
    number: '04',
    title: 'Enjoy your new look.',
    description:
      'Step into a seamless salon visit with trusted stylists, digital memberships, and tailored aftercare.',
    icon: <Sparkles className="h-5 w-5 text-champagne" />,
    detail: 'Complete grooming experience',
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
            <span className="section-label">
              The StyleHub Ritual
            </span>
            <h2 className="mt-3 section-title">
              Four Effortless Steps to{' '}
              <span className="text-accent-ink">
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
              className="h-full w-full transform-gpu will-change-transform bg-gradient-to-r from-[#C9A46A] via-[#E8D4B0] to-[#C9A46A]"
            />
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, idx) => (
              <Reveal key={step.number} delay={idx * 0.04}>
                <div className="group relative flex h-full transform-gpu flex-col justify-between rounded-3xl border border-line bg-elevated p-7 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-champagne/45">
                  <div>
                    <div className="mb-8 flex items-center justify-between">
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/35 bg-surface shadow-[0_4px_16px_rgba(201,164,106,0.12)] transition-transform group-hover:scale-105">
                        {step.icon}
                      </div>
                      <span className="font-mono text-4xl font-semibold text-ink/15 transition-colors group-hover:text-champagne/45">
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
