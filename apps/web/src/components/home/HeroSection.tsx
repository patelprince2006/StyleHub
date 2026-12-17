'use client';

import {
  CalendarCheck,
  Compass,
  LocateFixed,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/providers/toast-provider';

export function HeroSection() {
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [locationTerm, setLocationTerm] = useState('');
  const [locating, setLocating] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchTerm.trim()) qs.set('search', searchTerm.trim());
    if (locationTerm.trim()) qs.set('city', locationTerm.trim());
    router.push(`/salons${qs.toString() ? `?${qs.toString()}` : ''}`);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: 'error',
        title: 'Location Unavailable',
        message: 'Your browser does not support geolocation. Enter a city instead.',
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        router.push(
          `/salons?lat=${latitude.toFixed(5)}&lng=${longitude.toFixed(5)}&sort=nearest`,
        );
      },
      () => {
        setLocating(false);
        toast({
          variant: 'info',
          title: 'Location Permission Denied',
          message: 'Enter your city manually in the location box to find salons.',
        });
      },
      { timeout: 8000 },
    );
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-[84vh] w-full items-center overflow-hidden bg-canvas pt-24 pb-16"
    >
      {/* High-quality salon architectural background */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1800&q=80"
          alt="Luxury StyleHub salon studio"
          className="h-full w-full object-cover opacity-20 dark:opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-canvas/90 via-canvas/85 to-canvas" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-7 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-surface px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-accent-ink shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-champagne" />
            Verified Salons · Instant Scheduling · Real-Time Updates
          </div>

          <h1 className="font-heading text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Find Your Perfect Salon.{' '}
            <span className="font-serif italic font-medium text-accent-ink">
              Book Your Perfect Style.
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            Discover verified hair studios, barbershops, and grooming sanctuaries near you. Compare real-time availability, select your stylist, and book in seconds.
          </p>

          {/* Commercial Marketplace Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-6 grid max-w-4xl gap-2.5 rounded-2xl border border-line bg-surface p-2.5 shadow-lg sm:grid-cols-12"
          >
            <div className="relative flex items-center sm:col-span-5">
              <Search className="absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Salon name or service (e.g. Haircut, Balayage)"
                className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none"
              />
            </div>

            <div className="relative flex items-center sm:col-span-4">
              <MapPin className="absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={locationTerm}
                onChange={(e) => setLocationTerm(e.target.value)}
                placeholder="City or area (e.g. Mumbai)"
                className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none"
              />
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locating}
                title="Detect my current location"
                aria-label="Detect current location"
                className="absolute right-2 rounded-lg p-1.5 text-champagne transition-colors hover:bg-elevated"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
            </div>

            <Button type="submit" size="lg" className="h-11 sm:col-span-3">
              Search Salons
            </Button>
          </form>

          {/* Primary CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/book">
              <Button size="lg" className="rounded-full px-7">
                <CalendarCheck className="h-4 w-4" />
                Book Appointment
              </Button>
            </Link>
            <Link href="/salons">
              <Button size="lg" variant="outline" className="rounded-full px-7">
                <Compass className="h-4 w-4 text-champagne" />
                Explore Salons
              </Button>
            </Link>
            <Button
              type="button"
              size="lg"
              variant="ghost"
              onClick={handleDetectLocation}
              disabled={locating}
              className="rounded-full"
            >
              <LocateFixed className="h-4 w-4 text-champagne" />
              {locating ? 'Locating...' : 'Salons Near Me'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
