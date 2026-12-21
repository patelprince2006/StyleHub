'use client';

import {
  ArrowRight,
  CalendarCheck,
  Clock,
  LocateFixed,
  Scissors,
  Sparkles,
  Tag,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SalonCard } from '@/components/salons/SalonCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { formatINR } from '@/lib/utils';

export function PopularNearbySalonsSection() {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const requestGpsLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setLocating(false);
        // Gracefully show best/top-rated salons if location permission is not granted
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  useEffect(() => {
    requestGpsLocation();
  }, []);

  const salonsQuery = useQuery({
    queryKey: ['salons-nearby', 'home', coords?.lat, coords?.lng],
    queryFn: async () =>
      apiClient.salons.nearby({
        lat: coords?.lat,
        lng: coords?.lng,
        radiusKm: 50,
        limit: 6,
      }),
  });

  const salons = salonsQuery.data?.data ?? [];
  const radiusFallback = Boolean(
    (salonsQuery.data?.meta as { radiusFallback?: boolean } | undefined)?.radiusFallback,
  );

  return (
    <section
      id="popular-salons"
      className="border-t border-line bg-canvas py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              <LocateFixed className="h-3.5 w-3.5" />
              <span>
                {coords
                  ? radiusFallback
                    ? 'Nearest & Best Salons'
                    : 'Near Your Location'
                  : 'Best Rated Studios'}
              </span>
            </div>
            <h2 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
              {coords ? 'Nearby & Best Salons' : 'Popular Salons Near You'}
            </h2>
            <p className="max-w-xl text-sm text-ink-muted">
              {radiusFallback
                ? 'No salons pinned within 50 km yet — showing the closest and highest-rated studios available.'
                : 'Live salons with real-time opening status, starting prices, GPS distances, and instant slot booking.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={coords ? 'bronze' : 'outline'}
              className="rounded-full"
              onClick={requestGpsLocation}
              disabled={locating}
            >
              <LocateFixed className="h-4 w-4" />
              {locating ? 'Locating...' : coords ? 'GPS Active' : 'Use My Location'}
            </Button>
            <Link
              href={
                coords
                  ? `/salons?lat=${coords.lat}&lng=${coords.lng}&sort=nearest`
                  : '/salons'
              }
            >
              <Button variant="outline" className="rounded-full">
                View All Salons
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {salonsQuery.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-96 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        ) : salons.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-sm text-ink-muted">
              No verified salons matched nearby yet. Explore the full salon directory or register your salon today.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link href="/salons">
                <Button variant="outline" size="sm">
                  Browse All Salons
                </Button>
              </Link>
              <Link href="/register?role=SALON_OWNER">
                <Button size="sm">Partner Your Salon</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {salons.map((salon) => (
              <SalonCard key={salon.id} salon={salon} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function PopularServicesSection() {
  const servicesQuery = useQuery({
    queryKey: ['popular-services'],
    queryFn: async () => (await apiClient.services.popular(6)).data,
  });

  const services = servicesQuery.data ?? [];

  return (
    <section
      id="popular-services"
      className="border-t border-line bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              <Scissors className="h-3.5 w-3.5" />
              <span>Bookable Treatments</span>
            </div>
            <h2 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
              Popular Salon Services
            </h2>
            <p className="max-w-xl text-sm text-ink-muted">
              Transparent pricing and exact duration from verified salons across Haircuts, Beard Care, Colouring, and Spa rituals.
            </p>
          </div>
          <Link href="/book">
            <Button variant="outline" className="rounded-full">
              Book a Service
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {servicesQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-line bg-elevated p-8 text-center text-sm text-ink-muted">
            Services will appear here as verified salons publish their menus.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-canvas p-5 shadow-sm transition-colors hover:border-champagne/60"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="bronze" className="mb-2 text-[10px]">
                        {service.category}
                      </Badge>
                      <h3 className="font-heading text-lg font-semibold text-ink">
                        {service.name}
                      </h3>
                      {service.salon && (
                        <p className="text-xs text-ink-muted">
                          {service.salon.name} · {service.salon.city}
                        </p>
                      )}
                    </div>
                    <span className="font-heading text-lg font-semibold text-accent-ink">
                      {formatINR(service.price)}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {service.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Clock className="h-3.5 w-3.5 text-champagne" />
                    {service.durationMinutes} min
                  </span>
                  <Link
                    href={`/book?salonId=${service.salonId}&serviceId=${service.id}`}
                  >
                    <Button size="sm">
                      <CalendarCheck className="h-3.5 w-3.5" />
                      Book Now
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const OFFERS = [
  {
    code: 'FIRSTCUT20',
    title: 'First Studio Appointment',
    description:
      'Discover any verified salon on StyleHub with transparent pricing and zero booking fees.',
    tag: 'New Members',
  },
  {
    code: 'WEEKDAYGLOW',
    title: 'Mid-Week Spa & Colour Slots',
    description:
      'Enjoy faster stylist availability Tuesday through Thursday mornings across partner studios.',
    tag: 'Weekday Perks',
  },
  {
    code: 'INSTANTIST',
    title: 'Zero-Wait Instant Scheduling',
    description:
      'Real-time slot checks with automatic stylist assignment when your favorite expert is busy.',
    tag: 'Smart Booking',
  },
];

export function SpecialOffersSection() {
  return (
    <section
      id="special-offers"
      className="border-t border-line bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
            <Tag className="h-3.5 w-3.5" />
            <span>Curated Privileges</span>
          </div>
          <h2 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
            Special Offers &amp; Booking Perks
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {OFFERS.map((offer) => (
            <div
              key={offer.code}
              className="flex flex-col justify-between rounded-2xl border border-champagne/30 bg-elevated p-6 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="bronze">{offer.tag}</Badge>
                  <span className="rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
                    {offer.code}
                  </span>
                </div>
                <h3 className="font-heading text-xl font-semibold text-ink">
                  {offer.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {offer.description}
                </p>
              </div>
              <div className="pt-5">
                <Link href="/salons">
                  <Button variant="outline" size="sm" className="w-full">
                    <Sparkles className="h-3.5 w-3.5 text-champagne" />
                    Browse Eligible Salons
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
