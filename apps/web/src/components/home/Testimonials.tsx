'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { useState } from 'react';
import { AnimatedCounter } from '@/components/animations/AnimatedCounter';
import { Reveal } from '@/components/animations/Reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SHOWCASE_TESTIMONIALS } from '@/data/showcase-data';

export function Testimonials() {
  const [activeIndex, setActiveIndex] = useState(0);

  const prev = () =>
    setActiveIndex(
      (i) => (i - 1 + SHOWCASE_TESTIMONIALS.length) % SHOWCASE_TESTIMONIALS.length,
    );
  const next = () =>
    setActiveIndex((i) => (i + 1) % SHOWCASE_TESTIMONIALS.length);

  const current = SHOWCASE_TESTIMONIALS[activeIndex];

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden border-t border-white/10 bg-[#08090D] py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.12),transparent_70%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-14 grid gap-8 border-b border-white/10 pb-12 sm:grid-cols-3">
            <div>
              <p className="font-heading text-4xl font-semibold text-[#E8D4B0] sm:text-5xl">
                <AnimatedCounter value={98} suffix="%" />
              </p>
              <p className="mt-1.5 text-xs uppercase tracking-[0.18em] text-[#A5A5AC]">
                Studio Verification Precision
              </p>
            </div>
            <div>
              <p className="font-heading text-4xl font-semibold text-[#E8D4B0] sm:text-5xl">
                <AnimatedCounter value={4.9} decimals={1} suffix=" ★" />
              </p>
              <p className="mt-1.5 text-xs uppercase tracking-[0.18em] text-[#A5A5AC]">
                Illustrative Network Rating
              </p>
            </div>
            <div>
              <p className="font-heading text-4xl font-semibold text-[#E8D4B0] sm:text-5xl">
                <AnimatedCounter value={4} suffix=" Roles" />
              </p>
              <p className="mt-1.5 text-xs uppercase tracking-[0.18em] text-[#A5A5AC]">
                Dedicated RBAC Architecture
              </p>
            </div>
          </div>
        </Reveal>

        {/* Editorial Quote Stage */}
        <div className="relative rounded-3xl border border-white/10 bg-[#11131A]/90 p-8 sm:p-14">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Badge variant="outline">Illustrative Feedback · Community Voices</Badge>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={prev}
                aria-label="Previous testimonial"
                className="rounded-full"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={next}
                aria-label="Next testimonial"
                className="rounded-full"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Quote className="mb-5 h-9 w-9 text-[#C9A46A]/60" />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <blockquote className="font-serif text-2xl italic leading-relaxed text-[#F8F7F4] sm:text-3xl lg:text-4xl">
                &ldquo;{current.quote}&rdquo;
              </blockquote>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                <div>
                  <p className="font-heading text-lg font-semibold text-[#E8D4B0]">
                    {current.author}
                  </p>
                  <p className="text-xs text-[#A5A5AC]">{current.role}</p>
                </div>
                <Badge variant="bronze">{current.tag}</Badge>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
