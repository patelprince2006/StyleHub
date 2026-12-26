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
      className="relative flex w-full items-center overflow-hidden bg-canvas pb-8 pt-24 sm:min-h-[84vh] sm:pb-16"
    >
      {/* High-quality salon architectural background */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1800&q=80"
          srcSet="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=640&q=75 640w, https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=960&q=75 960w, https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1800&q=80 1800w"
          sizes="100vw"
          alt="Luxury StyleHub salon studio"
          className="h-full w-full object-cover opacity-20 dark:opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-canvas/90 via-canvas/85 to-canvas" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-4 text-center sm:space-y-7">
          <div className="hidden items-center gap-2 rounded-full border border-champagne/35 bg-surface px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-accent-ink shadow-sm sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-champagne" />
            Verified Salons · Instant Scheduling · Real-Time Updates
          </div>

          <h1 className="text-balance font-heading text-[clamp(1.65rem,8vw,2.5rem)] font-semibold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Find Your Perfect Salon.{' '}
            <span className="block font-serif italic font-medium text-accent-ink sm:inline">
              Book Your Perfect Style.
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-lg">
            Find verified salons near you, compare available times and book your stylist.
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
                aria-label="Salon name or service"
                placeholder="Salon name or service"
                className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-base text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none sm:text-sm"
              />
            </div>

            <div className="relative flex items-center sm:col-span-4">
              <MapPin className="absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={locationTerm}
                onChange={(e) => setLocationTerm(e.target.value)}
                placeholder="City or area"
                aria-label="City or area"
                className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-12 text-base text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locating}
                title="Detect my current location"
                aria-label="Detect current location"
                className="absolute right-0 grid h-11 w-11 place-items-center rounded-lg text-champagne transition-colors hover:bg-elevated"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
            </div>

            <Button type="submit" size="lg" className="h-11 px-3 sm:col-span-3">
              Search Salons
            </Button>
          </form>

          {/* Primary CTAs */}
          <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-3 sm:pt-2">
            <Link href="/book">
              <Button size="lg" className="w-full rounded-full px-2 text-sm sm:px-7 sm:text-base">
                <CalendarCheck className="h-4 w-4" />
                <span className="sm:hidden">Book Now</span>
                <span className="hidden sm:inline">Book Appointment</span>
              </Button>
            </Link>
            <Link href="/salons">
              <Button size="lg" variant="outline" className="w-full gap-1 rounded-full px-2 text-sm sm:gap-2 sm:px-7 sm:text-base">
                <Compass className="hidden h-4 w-4 text-champagne min-[350px]:block" />
                Explore Salons
              </Button>
            </Link>
            <Button
              type="button"
              size="lg"
              variant="ghost"
              onClick={handleDetectLocation}
              disabled={locating}
              className="col-span-2 rounded-full"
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
