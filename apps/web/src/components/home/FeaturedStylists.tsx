'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Award, Briefcase, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import { Reveal } from '@/components/animations/Reveal';
import { Badge } from '@/components/ui/badge';
import { SHOWCASE_STYLISTS } from '@/data/showcase-data';
import { cn } from '@/lib/utils';

export function FeaturedStylists() {
  const [activeId, setActiveId] = useState(SHOWCASE_STYLISTS[0].id);
  const [activePortfolioIdx, setActivePortfolioIdx] = useState(0);

  const activeStylist =
    SHOWCASE_STYLISTS.find((s) => s.id === activeId) || SHOWCASE_STYLISTS[0];

  return (
    <section
      id="featured-stylists"
      className="relative border-t border-line bg-canvas py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne">
                Master Craftspeople
              </span>
              <h2 className="mt-2 font-heading text-3xl font-semibold text-ink sm:text-5xl">
                Featured{' '}
                <span className="font-serif italic font-medium text-accent-ink">
                  Artisan Stylists
                </span>
              </h2>
            </div>
            <p className="max-w-md text-sm text-ink-muted">
              Select a stylist to inspect their specialization, years of craft, and signature lookbook portfolio.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Active Stylist Editorial Spotlight */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStylist.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--card-shadow)]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  {/* Portrait */}
                  <div className="relative h-80 sm:col-span-5 sm:h-auto">
                    <img
                      src={activeStylist.avatar}
                      loading="lazy"
                      alt={activeStylist.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#08090D]/30" />
                    <div className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-[#08090D]/85 px-3 py-1">
                      <Star className="h-3.5 w-3.5 fill-[#C9A46A] text-[#C9A46A]" />
                      <span className="text-xs font-semibold text-[#F8F7F4]">
                        {activeStylist.rating.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Bio & Portfolio Preview */}
                  <div className="flex min-w-0 flex-col justify-between gap-6 p-4 sm:col-span-7 sm:p-8">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="bronze">{activeStylist.role}</Badge>
                        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                          <Briefcase className="h-3.5 w-3.5 text-champagne" />
                          {activeStylist.experienceYears} yrs exp
                        </span>
                      </div>

                      <div>
                        <h3 className="font-heading text-3xl font-semibold text-ink">
                          {activeStylist.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-accent-ink">
                          <MapPin className="h-3.5 w-3.5 text-champagne" />
                          {activeStylist.salonName}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-ink-muted">
                        {activeStylist.bio}
                      </p>

                      <div className="rounded-xl border border-line bg-elevated p-3 text-xs">
                        <span className="text-ink-muted">Specialization: </span>
                        <span className="font-medium text-ink">
                          {activeStylist.specialization}
                        </span>
                      </div>
                    </div>

                    {/* Portfolio Preview Strip */}
                    <div className="space-y-2.5 border-t border-line pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-semibold uppercase tracking-[0.16em] text-champagne">
                          Portfolio Preview
                        </span>
                        <span className="text-ink-muted">
                          {activeStylist.portfolio[activePortfolioIdx]?.title}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {activeStylist.portfolio.map((work, idx) => (
                          <button
                            key={work.title}
                            type="button"
                            onClick={() => setActivePortfolioIdx(idx)}
                            className={cn(
                              'group relative aspect-[4/3] overflow-hidden rounded-xl border transition-all',
                              activePortfolioIdx === idx
                                ? 'border-champagne ring-2 ring-champagne/30'
                                : 'border-line opacity-80 hover:opacity-100',
                            )}
                          >
                            <img
                              src={work.image}
                              loading="lazy"
                              alt={work.title}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Interactive Roster Selector */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            {SHOWCASE_STYLISTS.map((stylist, index) => {
              const selected = stylist.id === activeStylist.id;
              return (
                <Reveal key={stylist.id} delay={index * 0.04}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(stylist.id);
                      setActivePortfolioIdx(0);
                    }}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors duration-200',
                      selected
                        ? 'border-champagne bg-elevated shadow-[0_10px_28px_rgba(201,164,106,0.12)]'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-elevated/60',
                    )}
                  >
                    <img
                      src={stylist.avatar}
                      loading="lazy"
                      alt={stylist.name}
                      className="h-12 w-12 shrink-0 rounded-2xl object-cover sm:h-16 sm:w-16"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-2">
                        <h4 className="font-heading text-lg font-semibold text-ink">
                          {stylist.name}
                        </h4>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-ink">
                          <Star className="h-3 w-3 fill-champagne text-champagne" />
                          {stylist.rating.toFixed(2)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-champagne">
                        {stylist.specialization}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                        <Award className="h-3 w-3 text-champagne" />
                        {stylist.experienceYears} years · {stylist.salonName}
                      </p>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
