'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { useState } from 'react';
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
      className="relative overflow-hidden border-t border-line bg-canvas py-16 sm:py-24"
    >
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
            Client Stories
          </span>
          <h2 className="mt-2 font-heading text-3xl font-semibold text-ink sm:text-4xl">
            Trusted by Guests &amp; Studio Owners
          </h2>
        </div>

        <div className="relative rounded-3xl border border-line bg-surface p-8 shadow-[var(--card-shadow)] sm:p-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <Badge variant="outline">Customer Testimonials</Badge>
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

          <Quote className="mb-4 h-8 w-8 text-champagne/60" />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <blockquote className="font-serif text-xl italic leading-relaxed text-ink sm:text-2xl lg:text-3xl">
                &ldquo;{current.quote}&rdquo;
              </blockquote>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <div>
                  <p className="font-heading text-base font-semibold text-accent-ink">
                    {current.author}
                  </p>
                  <p className="text-xs text-ink-muted">{current.role}</p>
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
