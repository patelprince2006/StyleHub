'use client';

import { SalonDto } from '@stylehub/shared';
import { ExternalLink, MapPin, Navigation, Star } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn, formatINR, getGoogleMapsDirectionsUrl } from '@/lib/utils';

interface SalonMapProps {
  salons: SalonDto[];
  userLocation?: { lat: number; lng: number } | null;
  selectedSalonId?: string | null;
  onSelectSalon?: (salon: SalonDto) => void;
  heightClass?: string;
}

declare global {
  interface Window {
    google?: {
      maps?: any;
    };
  }
}

export function SalonMap({
  salons,
  userLocation,
  selectedSalonId,
  onSelectSalon,
  heightClass = 'h-[440px]',
}: SalonMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  const [googleReady, setGoogleReady] = useState(false);
  const [activeSalon, setActiveSalon] = useState<SalonDto | null>(
    salons.find((s) => s.id === selectedSalonId) || salons[0] || null,
  );

  useEffect(() => {
    if (selectedSalonId) {
      const found = salons.find((s) => s.id === selectedSalonId);
      if (found) setActiveSalon(found);
    } else if (!activeSalon && salons.length > 0) {
      setActiveSalon(salons[0]);
    }
  }, [selectedSalonId, salons, activeSalon]);

  useEffect(() => {
    if (!apiKey || typeof window === 'undefined') return;
    if (window.google?.maps) {
      setGoogleReady(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-stylehub-gmaps="true"]',
    );
    if (existing) {
      existing.addEventListener('load', () => setGoogleReady(true));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.stylehubGmaps = 'true';
    script.onload = () => setGoogleReady(true);
    document.head.appendChild(script);
  }, [apiKey]);

  useEffect(() => {
    if (!googleReady || !mapContainerRef.current || !window.google?.maps) return;

    const gmaps = window.google.maps;
    const withCoords = salons.filter(
      (s) => s.latitude !== null && s.longitude !== null,
    );
    const center = userLocation
      ? { lat: userLocation.lat, lng: userLocation.lng }
      : withCoords[0]
        ? { lat: withCoords[0].latitude!, lng: withCoords[0].longitude! }
        : { lat: 19.076, lng: 72.8777 }; // Mumbai default

    const map = new gmaps.Map(mapContainerRef.current, {
      center,
      zoom: withCoords.length <= 1 ? 14 : 12,
      mapTypeControl: false,
      streetViewControl: false,
    });

    if (userLocation) {
      new gmaps.Marker({
        position: { lat: userLocation.lat, lng: userLocation.lng },
        map,
        title: 'Your Location',
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#2563EB',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2,
        },
      });
    }

    for (const s of withCoords) {
      const marker = new gmaps.Marker({
        position: { lat: s.latitude!, lng: s.longitude! },
        map,
        title: s.name,
      });
      marker.addListener('click', () => {
        setActiveSalon(s);
        onSelectSalon?.(s);
      });
    }
  }, [googleReady, salons, userLocation, onSelectSalon]);

  const hasValidCoord = (lat?: number | null, lng?: number | null) =>
    lat !== null &&
    lat !== undefined &&
    lng !== null &&
    lng !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0);

  const mappedSalons = salons.filter((s) =>
    hasValidCoord(s.latitude, s.longitude),
  );
  const focusSalon = activeSalon || mappedSalons[0] || salons[0] || null;
  const mapCoords =
    focusSalon && hasValidCoord(focusSalon.latitude, focusSalon.longitude)
      ? { lat: focusSalon.latitude!, lng: focusSalon.longitude! }
      : userLocation && hasValidCoord(userLocation.lat, userLocation.lng)
        ? { lat: userLocation.lat, lng: userLocation.lng }
        : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      {apiKey && googleReady ? (
        <div ref={mapContainerRef} className={cn('w-full', heightClass)} />
      ) : (
        <div className={cn('relative flex flex-col justify-between overflow-hidden bg-elevated p-5', heightClass)}>
          {/* OpenStreetMap embedded viewport for focus salon (or user location) when Google Maps JS key isn't set */}
          {mapCoords ? (
            <iframe
              title={focusSalon ? `Map of ${focusSalon.name}` : 'Your current location'}
              className="absolute inset-0 h-full w-full border-0 opacity-90 dark:invert-[0.88] dark:hue-rotate-180"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapCoords.lng - 0.025}%2C${mapCoords.lat - 0.02}%2C${mapCoords.lng + 0.025}%2C${mapCoords.lat + 0.02}&layer=mapnik&marker=${mapCoords.lat}%2C${mapCoords.lng}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink-muted">
              Location coordinates unavailable for map preview
            </div>
          )}

          {/* Top Salon Marker Switcher Pills */}
          {salons.length > 1 && (
            <div className="relative z-10 flex max-w-full gap-2 overflow-x-auto pb-2 no-scrollbar">
              {salons.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveSalon(s);
                    onSelectSalon?.(s);
                  }}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm transition-colors',
                    focusSalon?.id === s.id
                      ? 'border-champagne bg-champagne text-[#08090D]'
                      : 'border-line bg-surface/95 text-ink hover:bg-elevated',
                  )}
                >
                  <MapPin className="h-3 w-3" />
                  {s.name}
                  {s.distanceKm !== undefined && s.distanceKm !== null && (
                    <span className="opacity-75">· {s.distanceKm} km</span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Bottom Floating Active Salon Card */}
          {focusSalon && (
            <div className="relative z-10 mt-auto flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface/95 p-4 shadow-lg sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-heading text-base font-semibold text-ink">
                    {focusSalon.name}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink">
                    <Star className="h-3 w-3 fill-champagne text-champagne" />
                    {focusSalon.averageRating > 0 ? focusSalon.averageRating.toFixed(1) : 'New'}
                  </span>
                </div>
                <p className="truncate text-xs text-ink-muted">
                  {focusSalon.address}, {focusSalon.city}
                  {focusSalon.startingPrice ? ` · From ${formatINR(focusSalon.startingPrice)}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <a
                  href={getGoogleMapsDirectionsUrl(focusSalon)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button type="button" size="sm" variant="outline">
                    <Navigation className="h-3.5 w-3.5 text-champagne" />
                    Directions
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
                <Link href={`/salons/${focusSalon.id}`}>
                  <Button type="button" size="sm">
                    View &amp; Book
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
