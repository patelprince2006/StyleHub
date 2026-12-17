'use client';

import {
  Clock,
  MapPin,
  Navigation,
  ShieldCheck,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Reveal } from '@/components/animations/Reveal';
import { TiltCard } from '@/components/animations/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SHOWCASE_SALONS, ShowcaseSalon } from '@/data/showcase-data';
import { cn } from '@/lib/utils';

export function NearbySalons() {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [selectedSalon, setSelectedSalon] = useState<ShowcaseSalon | null>(null);
  const [showAllModal, setShowAllModal] = useState(false);

  const categories = ['ALL', ...Array.from(new Set(SHOWCASE_SALONS.map((s) => s.category)))];

  const filteredSalons = useMemo(() => {
    return SHOWCASE_SALONS.filter((salon) => {
      if (categoryFilter !== 'ALL' && salon.category !== categoryFilter) return false;
      if (onlyOpen && !salon.isOpen) return false;
      return true;
    });
  }, [categoryFilter, onlyOpen]);

  return (
    <section
      id="discover-salons"
      className="relative border-t border-line bg-canvas py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-champagne">
                <Navigation className="h-3.5 w-3.5" />
                <span>Curated Network · Showcase Directory</span>
              </div>
              <h2 className="font-heading text-3xl font-semibold text-ink sm:text-5xl">
                Discover Nearby{' '}
                <span className="font-serif italic font-medium text-accent-ink">
                  Verified Salons
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Browse illustrative flagship studios showing how verified StyleHub salons appear ahead of Phase 2 live GPS booking.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAllModal(true)}
              className="shrink-0 rounded-full"
            >
              View All Salons ({SHOWCASE_SALONS.length})
            </Button>
          </div>
        </Reveal>

        {/* Interactive Filter Controls */}
        <Reveal delay={0.04}>
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-3">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-xs font-medium transition-colors',
                    categoryFilter === cat
                      ? 'bg-champagne text-[#08090D]'
                      : 'text-ink-muted hover:bg-elevated hover:text-ink',
                  )}
                >
                  {cat === 'ALL' ? 'All Disciplines' : cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyOpen((prev) => !prev)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors',
                onlyOpen
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-line bg-elevated text-ink-muted hover:text-ink',
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Open Now Only
            </button>
          </div>
        </Reveal>

        {filteredSalons.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-12 text-center">
            <p className="text-sm text-ink-muted">
              No showcase salons match the current filter.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setCategoryFilter('ALL');
                setOnlyOpen(false);
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2">
            {filteredSalons.map((salon, index) => (
              <Reveal key={salon.id} delay={index * 0.04}>
                <TiltCard className="h-full rounded-3xl">
                  <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--card-shadow)] transition-colors hover:border-champagne/55">
                    <div className="relative h-64 overflow-hidden">
                      <img
                        src={salon.image}
                        alt={salon.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/30 to-transparent" />

                      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                        <Badge
                          className={cn(
                            salon.isOpen
                              ? 'border-emerald-500/35 bg-emerald-950/85 text-emerald-300'
                              : 'border-rose-500/35 bg-rose-950/85 text-rose-300',
                          )}
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              salon.isOpen ? 'bg-emerald-400' : 'bg-rose-400',
                            )}
                          />
                          {salon.isOpen ? 'Open Now' : 'Closed'}
                        </Badge>

                        <span className="rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 text-xs font-semibold text-[#E8D4B0]">
                          {salon.distance} · {salon.priceRange}
                        </span>
                      </div>

                      <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#C9A46A]">
                            {salon.category}
                          </span>
                          <h3 className="mt-0.5 font-heading text-2xl font-semibold text-[#F8F7F4]">
                            {salon.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#08090D]/85 px-2.5 py-1.5">
                          <Star className="h-3.5 w-3.5 fill-[#C9A46A] text-[#C9A46A]" />
                          <span className="text-xs font-semibold text-[#F8F7F4]">
                            {salon.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                      <div className="space-y-3">
                        <p className="text-sm leading-relaxed text-ink-muted">
                          {salon.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {salon.specialties.map((spec) => (
                            <span
                              key={spec}
                              className="rounded-lg border border-line bg-elevated px-2.5 py-1 text-[11px] text-accent-ink"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                        <div className="space-y-0.5 text-xs text-ink-muted">
                          <p className="flex items-center gap-1.5 text-ink">
                            <MapPin className="h-3.5 w-3.5 text-champagne" />
                            {salon.neighborhood}, {salon.city}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-champagne" />
                            {salon.hoursToday}
                          </p>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setSelectedSalon(salon)}
                          className="rounded-xl"
                        >
                          View Salon
                        </Button>
                      </div>
                    </div>
                  </article>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {/* Individual Salon Quick-View Modal */}
      <Dialog
        open={Boolean(selectedSalon)}
        onOpenChange={(open) => !open && setSelectedSalon(null)}
      >
        <DialogContent className="max-w-xl">
          {selectedSalon && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="bronze">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Demo Showcase Studio
                  </Badge>
                  <Badge variant="outline">{selectedSalon.priceRange}</Badge>
                </div>
                <DialogTitle className="pt-2 text-2xl">{selectedSalon.name}</DialogTitle>
                <DialogDescription>
                  {selectedSalon.category} · {selectedSalon.neighborhood}, {selectedSalon.city}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <img
                  src={selectedSalon.image}
                  alt={selectedSalon.name}
                  className="h-52 w-full rounded-2xl object-cover"
                />
                <p className="text-sm leading-relaxed text-ink-muted">
                  {selectedSalon.description}
                </p>
                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-elevated p-4 text-xs">
                  <div>
                    <span className="text-ink-muted">Rating</span>
                    <p className="mt-1 font-semibold text-ink">
                      {selectedSalon.rating.toFixed(1)} ★ ({selectedSalon.reviewCount} reviews)
                    </p>
                  </div>
                  <div>
                    <span className="text-ink-muted">Today&apos;s Hours</span>
                    <p className="mt-1 font-semibold text-ink">
                      {selectedSalon.hoursToday}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-champagne/30 bg-champagne/10 p-3 text-xs text-accent-ink">
                  Illustrative showcase listing. Create an account now to access live salon discovery &amp; instant appointments when Phase 2 launches.
                </div>
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setSelectedSalon(null)}>
                    Close
                  </Button>
                  <Link href="/register">
                    <Button>Join Platform</Button>
                  </Link>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* View All Salons Modal */}
      <Dialog open={showAllModal} onOpenChange={setShowAllModal}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>All Featured Showcase Studios</DialogTitle>
            <DialogDescription>
              Phase 1 illustrative studio roster · Owners can register real studios for verification today.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            {SHOWCASE_SALONS.map((salon) => (
              <div
                key={salon.id}
                className="flex items-center gap-3.5 rounded-2xl border border-line bg-elevated p-3.5"
              >
                <img
                  src={salon.image}
                  alt={salon.name}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-base font-semibold text-ink">
                    {salon.name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {salon.neighborhood} · {salon.distance}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-xs font-semibold text-champagne">
                      {salon.rating.toFixed(1)} ★
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllModal(false);
                        setSelectedSalon(salon);
                      }}
                      className="text-xs font-medium text-accent-ink hover:underline"
                    >
                      Inspect &rarr;
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-line pt-4">
            <span className="text-xs text-ink-muted">
              Own a salon? Submit your studio for verification.
            </span>
            <Link href="/register?role=SALON_OWNER">
              <Button size="sm">Register Your Salon</Button>
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
