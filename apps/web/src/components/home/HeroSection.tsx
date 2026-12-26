'use client';

import {
  ArrowDownRight,
  LocateFixed,
  MapPin,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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
    <>
      <section id="hero" className="bg-black text-white">
        <div className="home-wrap home-hero">
          <img
            src="/home/portrait.webp"
            width="1254"
            height="1254"
            fetchPriority="high"
            alt="A sculpted beard and swept-back cut beside a wooden shaving brush"
            className="hero-portrait"
          />
          <div className="relative">
            <h1 className="hero-title">
              Style
              <span className="flex items-center gap-[0.24em]">
                <img src="/home/trim.webp" alt="" className="h-[0.8em] w-[1.85em] object-cover object-[center_55%]" />
                Meets
              </span>
              Precision
            </h1>
            <p className="mt-5 max-w-[27rem] text-sm leading-relaxed text-stone-300 lg:text-base">
              From a fresh fade to a full restyle, find a salon near you and book a time that works.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-10 lg:gap-x-8">
              <Link className="home-action" href="/book">
                Book <span className="hidden sm:inline">appointment</span><span className="sm:hidden">now</span>
              </Link>
              <a href="#salon-search" className="home-shortcut">
                Find a salon <ArrowDownRight size={16} className="text-[#ceaa69]" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="home-wrap home-about" aria-labelledby="about-heading">
        <div className="flex flex-col items-start">
          <span className="section-label">About StyleHub</span>
          <h2 id="about-heading" className="section-title mt-3">
            Your neighborhood salons &amp; barber shops
          </h2>
          <img
            src="/home/trim.webp"
            alt="A barber trimming a client's beard"
            className="mt-10 hidden min-h-0 w-full flex-1 object-cover md:block"
            width="1122"
            height="1402"
            loading="lazy"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <img
            src="/home/cut.webp"
            alt="A stylist finishing a short fade in a sunlit barbershop"
            width="1536"
            height="1024"
            className="w-full"
            loading="lazy"
          />
          <form id="salon-search" role="search" aria-label="Find a salon" onSubmit={handleSearch}
            className="flex flex-1 scroll-mt-24 flex-col justify-center gap-4 bg-surface p-5 lg:p-10">
            <h3 className="home-subtitle">Find a salon</h3>
            <p className="text-sm leading-relaxed text-ink-muted">
              Compare services, prices and open appointments at verified local salons.
            </p>
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Salon name or service"
                placeholder="Salon name or service"
                className="h-12 w-full border border-line-strong bg-canvas pl-10 pr-3 text-ink focus:border-champagne sm:text-sm"
              />
            </div>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3.5 h-4 w-4 text-ink-muted" />
              <input
                value={locationTerm}
                onChange={(e) => setLocationTerm(e.target.value)}
                placeholder="City or area"
                aria-label="City or area"
                className="h-12 w-full border border-line-strong bg-canvas pl-10 pr-12 text-ink focus:border-champagne sm:text-sm"
              />
              <button type="button" onClick={handleDetectLocation} disabled={locating}
                title="Detect my current location" aria-label="Detect current location"
                className="absolute right-0 grid h-11 w-11 place-items-center text-accent-ink hover:bg-elevated">
                <LocateFixed className="h-4 w-4" />
              </button>
            </div>
            <button type="submit" className="home-action">Search salons</button>
            <button type="button" className="home-shortcut self-center text-accent-ink"
              onClick={handleDetectLocation} disabled={locating}>
              <LocateFixed size={16} /> {locating ? 'Locating...' : 'Salons near me'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
