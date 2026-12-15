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
      className="relative border-t border-white/10 bg-[#08090D] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C9A46A]">
                Master Craftspeople
              </span>
              <h2 className="mt-2 font-heading text-3xl font-semibold text-[#F8F7F4] sm:text-5xl">
                Featured{' '}
                <span className="font-serif italic font-medium text-[#E8D4B0]">
                  Artisan Stylists
                </span>
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#A5A5AC]">
              Select a stylist to inspect their specialization, years of craft, and signature lookbook portfolio.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Active Stylist Editorial Spotlight */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStylist.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="overflow-hidden rounded-3xl border border-white/10 bg-[#171A23]"
              >
                <div className="grid sm:grid-cols-12">
                  {/* Portrait */}
                  <div className="relative h-80 sm:col-span-5 sm:h-auto">
                    <img
                      src={activeStylist.avatar}
                      alt={activeStylist.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171A23] via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#171A23]/40" />
                    <div className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 backdrop-blur-md">
                      <Star className="h-3.5 w-3.5 fill-[#C9A46A] text-[#C9A46A]" />
                      <span className="text-xs font-semibold text-[#F8F7F4]">
                        {activeStylist.rating.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Bio & Portfolio Preview */}
                  <div className="flex flex-col justify-between gap-6 p-6 sm:col-span-7 sm:p-8">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="bronze">{activeStylist.role}</Badge>
                        <span className="inline-flex items-center gap-1 text-xs text-[#A5A5AC]">
                          <Briefcase className="h-3.5 w-3.5 text-[#C9A46A]" />
                          {activeStylist.experienceYears} yrs exp
                        </span>
                      </div>

                      <div>
                        <h3 className="font-heading text-3xl font-semibold text-[#F8F7F4]">
                          {activeStylist.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#E8D4B0]">
                          <MapPin className="h-3.5 w-3.5 text-[#C9A46A]" />
                          {activeStylist.salonName}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-[#A5A5AC]">
                        {activeStylist.bio}
                      </p>

                      <div className="rounded-xl border border-white/10 bg-[#11131A] p-3 text-xs">
                        <span className="text-[#A5A5AC]">Specialization: </span>
                        <span className="font-medium text-[#F8F7F4]">
                          {activeStylist.specialization}
                        </span>
                      </div>
                    </div>

                    {/* Portfolio Preview Strip */}
                    <div className="space-y-2.5 border-t border-white/10 pt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold uppercase tracking-[0.16em] text-[#C9A46A]">
                          Portfolio Preview
                        </span>
                        <span className="text-[#A5A5AC]">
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
                                ? 'border-[#C9A46A] ring-2 ring-[#C9A46A]/30'
                                : 'border-white/10 opacity-75 hover:opacity-100',
                            )}
                          >
                            <img
                              src={work.image}
                              alt={work.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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
                <Reveal key={stylist.id} delay={index * 0.08}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(stylist.id);
                      setActivePortfolioIdx(0);
                    }}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300',
                      selected
                        ? 'border-[#C9A46A] bg-[#171A23] shadow-[0_12px_36px_rgba(201,164,106,0.12)]'
                        : 'border-white/10 bg-[#11131A] hover:border-white/25 hover:bg-[#171A23]/60',
                    )}
                  >
                    <img
                      src={stylist.avatar}
                      alt={stylist.name}
                      className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="truncate font-heading text-lg font-semibold text-[#F8F7F4]">
                          {stylist.name}
                        </h4>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#E8D4B0]">
                          <Star className="h-3 w-3 fill-[#C9A46A] text-[#C9A46A]" />
                          {stylist.rating.toFixed(2)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[#C9A46A]">
                        {stylist.specialization}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#A5A5AC]">
                        <Award className="h-3 w-3 text-[#C9A46A]" />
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
