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
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SalonCard } from '@/components/salons/SalonCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ListLoadError } from '@/components/ui/list-load-error';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { formatINR } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

export function PopularNearbySalonsSection() {
  const { toast } = useToast();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const locationUnavailable = () => {
    setLocating(false);
    toast({
      variant: 'info',
      title: 'Location unavailable',
      message: 'Search by city or browse the salon list.',
    });
  };

  const requestGpsLocation = () => {
    if (!navigator.geolocation) return locationUnavailable();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      locationUnavailable,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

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
    <section id="popular-salons" className="border-t border-line bg-canvas py-16 sm:py-24">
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
              href={coords ? `/salons?lat=${coords.lat}&lng=${coords.lng}&sort=nearest` : '/salons'}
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
        ) : !salonsQuery.data && (salonsQuery.isError || salonsQuery.isPaused) ? (
          <ListLoadError label="salons" onRetry={() => void salonsQuery.refetch()} />
        ) : salons.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-sm text-ink-muted">
              No verified salons matched nearby yet. Explore the full salon directory or register
              your salon today.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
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
    <section id="popular-services" className="border-t border-line bg-surface py-16 sm:py-24">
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
              Transparent pricing and exact duration from verified salons across Haircuts, Beard
              Care, Colouring, and Spa rituals.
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
        ) : !servicesQuery.data && (servicesQuery.isError || servicesQuery.isPaused) ? (
          <ListLoadError label="services" onRetry={() => void servicesQuery.refetch()} />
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
                  <Link href={`/book?salonId=${service.salonId}&serviceId=${service.id}`}>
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

export function SpecialOffersSection() {
  const q = useQuery({
    queryKey: ['offers'],
    queryFn: async () => (await apiClient.promotions()).data,
  });
  return (
    <section id="special-offers" className="border-t border-line bg-surface py-16">
      <div className="mx-auto max-w-7xl space-y-6 px-5">
        <p className="text-xs uppercase tracking-widest text-champagne">Member benefits</p>
        <h2 className="font-heading text-4xl text-ink">Plan your next visit</h2>
        <p className="text-ink-muted">
          Browse stylist portfolios, check the live queue and compare memberships. Participating
          salons offer points on completed appointments.
        </p>
        <Link className="inline-block text-champagne" href="/salons">
          Explore salons &rarr;
        </Link>
        {q.isError ? (
          <Button onClick={() => q.refetch()}>Retry offers</Button>
        ) : q.isPending ? (
          <Skeleton className="h-24" />
        ) : q.data.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {q.data.map((c) => (
              <Link
                className="rounded-2xl border border-line p-6 transition-colors hover:border-champagne"
                key={c.id}
                href={'/salons/' + c.salonId}
              >
                <p>{c.salon.name}</p>
                <h3 className="my-3 font-heading text-2xl text-champagne">
                  {c.value}
                  {c.percent ? '%' : ' INR'} off | {c.code}
                </h3>
                <p>
                  {c.services.map((s) => s.name).join(', ') || 'All services'} | INR {c.minimum}{' '}
                  minimum | Up to INR {c.maximum}
                </p>
                <p>
                  {c.firstOnly ? 'First visit only. ' : ''}
                  {c.membersOnly ? 'Members only.' : ''} Apply on an accepted appointment.
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p>No live offers today.</p>
        )}
      </div>
    </section>
  );
}
