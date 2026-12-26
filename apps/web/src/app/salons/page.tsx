'use client';

import { GenderFocus, SALON_CATEGORIES } from '@stylehub/shared';
import {
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { SalonMap } from '@/components/maps/SalonMap';
import { SalonCard } from '@/components/salons/SalonCard';
import { Button } from '@/components/ui/button';
import { ListLoadError } from '@/components/ui/list-load-error';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

function SalonDiscoveryContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [category, setCategory] = useState('ALL');
  const [genderFocus, setGenderFocus] = useState<string>('ALL');
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [openNow, setOpenNow] = useState(false);
  const [availableNow, setAvailableNow] = useState(false);
  const [haircutSpecialist, setHaircutSpecialist] = useState(false);
  const [sort, setSort] = useState<'nearest' | 'rating' | 'price' | 'popular'>(
    (searchParams.get('sort') as 'nearest' | 'rating' | 'price' | 'popular') ||
      'rating',
  );
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedMapSalonId, setSelectedMapSalonId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(() => {
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    return !Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0
      ? { lat, lng }
      : null;
  });
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (userLocation && sort === 'rating' && searchParams.get('sort') === 'nearest') {
      setSort('nearest');
    }
  }, [userLocation, sort, searchParams]);

  const salonsQuery = useQuery({
    queryKey: [
      'salons-discover',
      search,
      city,
      category,
      genderFocus,
      minRating,
      maxPrice,
      radiusKm,
      openNow,
      availableNow,
      haircutSpecialist,
      sort,
      page,
      userLocation?.lat,
      userLocation?.lng,
    ],
    queryFn: () =>
      apiClient.salons.discover({
        search: search || undefined,
        city: city || undefined,
        category,
        genderFocus,
        minRating,
        maxPrice,
        openNow,
        availableNow,
        haircutSpecialist,
        lat: userLocation?.lat,
        lng: userLocation?.lng,
        radiusKm: userLocation && radiusKm > 0 ? radiusKm : undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        variant: 'error',
        title: 'Geolocation Unavailable',
        message: 'Please enter your city manually in the location field.',
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setCity('');
        setSort('nearest');
        setPage(1);
        toast({
          variant: 'success',
          title: 'Location Updated',
          message: 'Showing salons nearest to your current GPS coordinates.',
        });
      },
      (err) => {
        setLocating(false);
        const message =
          err.code === err.PERMISSION_DENIED
            ? 'Location access denied. Allow GPS in your browser or filter manually by city.'
            : err.code === err.TIMEOUT
              ? 'GPS lookup timed out. Please try again or filter manually by city.'
              : 'Could not detect your GPS location. You can filter manually by city instead.';
        toast({
          variant: 'info',
          title: 'Location Unavailable',
          message,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const resetFilters = () => {
    setSearch('');
    setCity('');
    setCategory('ALL');
    setGenderFocus('ALL');
    setMinRating(undefined);
    setMaxPrice(undefined);
    setOpenNow(false);
    setAvailableNow(false);
    setHaircutSpecialist(false);
    setUserLocation(null);
    setSort('rating');
    setPage(1);
  };

  const salons = salonsQuery.data?.data ?? [];
  const meta = salonsQuery.data?.meta;
  const total = meta?.total ?? salons.length;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 pt-24 sm:px-6 lg:px-8">
      {/* Header & Search Controls */}
      <div className="mb-8 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              Salon Marketplace
            </p>
            <h1 className="mt-1 font-heading text-3xl font-semibold text-ink sm:text-4xl">
              Discover Verified Salons
            </h1>
            {salonsQuery.data && (
              <p className="mt-1 text-sm text-ink-muted">
                {total} verified studio{total === 1 ? '' : 's'} with live availability in Asia/Kolkata
              </p>
            )}
          </div>

          <div className="grid shrink-0 grid-cols-2 items-center gap-2 rounded-xl border border-line bg-surface p-1 [&>button]:min-h-11 [&>button]:justify-center">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors',
                viewMode === 'list'
                  ? 'bg-champagne text-[#08090D]'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              <List className="h-3.5 w-3.5" />
              List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors',
                viewMode === 'map'
                  ? 'bg-champagne text-[#08090D]'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map View
            </button>
          </div>
        </div>

        {/* Search + Location + Geolocation Bar */}
        <div className="grid gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-sm lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search salons or services"
              placeholder="Salon or service"
              className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none"
            />
          </div>

          <div className="relative lg:col-span-4">
            <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by city"
              placeholder="City or area"
              className="h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-champagne focus:outline-none"
            />
          </div>

          <div className="flex gap-2 lg:col-span-3">
            <Button
              type="button"
              variant={userLocation ? 'bronze' : 'outline'}
              onClick={handleDetectLocation}
              disabled={locating}
              className="h-11 flex-1"
            >
              <LocateFixed className="h-4 w-4" />
              {locating ? 'Detecting...' : userLocation ? 'Near Me Active' : 'Use My Location'}
            </Button>
            {userLocation && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 shrink-0"
                onClick={() => setUserLocation(null)}
                aria-label="Clear GPS location"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Filters & Sorting Strip */}
        <Button
          type="button"
          variant="outline"
          className="w-full sm:hidden"
          aria-expanded={filtersOpen}
          aria-controls="salon-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {filtersOpen ? 'Hide filters and sorting' : 'Filters and sorting'}
        </Button>
        <div
          id="salon-filters"
          className={cn(
            'flex-wrap items-center gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-xs sm:flex',
            'max-sm:[&>select]:w-full max-sm:[&_select]:min-h-11 max-sm:[&_button]:min-h-11',
            filtersOpen ? 'flex' : 'hidden',
          )}
        >
          <span className="hidden items-center gap-1.5 px-1 font-semibold uppercase tracking-wider text-ink-muted sm:inline-flex">
            <SlidersHorizontal className="h-3.5 w-3.5 text-champagne" />
            Filters
          </span>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by salon category"
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {SALON_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={genderFocus}
            onChange={(e) => {
              setGenderFocus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by gender focus"
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
          >
            <option value="ALL">All Genders</option>
            <option value={GenderFocus.UNISEX}>Unisex</option>
            <option value={GenderFocus.MEN}>Men&apos;s Grooming</option>
            <option value={GenderFocus.WOMEN}>Women&apos;s Services</option>
          </select>

          <select
            value={minRating ?? ''}
            onChange={(e) => {
              setMinRating(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            aria-label="Filter by minimum rating"
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
          >
            <option value="">Any Rating</option>
            <option value="4">4.0★ &amp; above</option>
            <option value="4.5">4.5★ &amp; above</option>
          </select>

          <select
            value={maxPrice ?? ''}
            onChange={(e) => {
              setMaxPrice(e.target.value ? Number(e.target.value) : undefined);
              setPage(1);
            }}
            aria-label="Filter by starting price"
            className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
          >
            <option value="">Any Price</option>
            <option value="1000">Under ₹1,000</option>
            <option value="2000">Under ₹2,000</option>
            <option value="4000">Under ₹4,000</option>
          </select>

          {userLocation && (
            <select
              value={radiusKm}
              onChange={(e) => {
                setRadiusKm(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Filter by distance radius"
              className="h-9 rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
            >
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
              <option value="50">Within 50 km</option>
              <option value="0">Any Distance</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setOpenNow((v) => !v);
              setPage(1);
            }}
            className={cn(
              'h-9 rounded-xl border px-3 font-medium transition-colors',
              openNow
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-line bg-canvas text-ink-muted hover:text-ink',
            )}
          >
            Open Now
          </button>

          <button
            type="button"
            onClick={() => {
              setAvailableNow((v) => !v);
              setPage(1);
            }}
            className={cn(
              'h-9 rounded-xl border px-3 font-medium transition-colors',
              availableNow
                ? 'border-champagne bg-champagne/20 text-accent-ink'
                : 'border-line bg-canvas text-ink-muted hover:text-ink',
            )}
          >
            Available Today
          </button>

          <button
            type="button"
            onClick={() => {
              setHaircutSpecialist((v) => !v);
              setPage(1);
            }}
            className={cn(
              'h-9 rounded-xl border px-3 font-medium transition-colors',
              haircutSpecialist
                ? 'border-champagne bg-champagne/20 text-accent-ink'
                : 'border-line bg-canvas text-ink-muted hover:text-ink',
            )}
          >
            Haircut Specialists
          </button>

          <div className="ml-auto flex max-w-full items-center gap-2">
            <span className="text-ink-muted">Sort:</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as 'nearest' | 'rating' | 'price' | 'popular');
                setPage(1);
              }}
              aria-label="Sort salons"
              className="h-9 min-w-0 rounded-xl border border-line bg-canvas px-3 text-xs font-medium text-ink focus:border-champagne focus:outline-none"
            >
              {userLocation && <option value="nearest">Nearest First</option>}
              <option value="rating">Best / Highest Rated</option>
              <option value="price">Lowest Price</option>
              <option value="popular">Most Popular</option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-xs font-medium text-accent-ink hover:underline"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results Area */}
      {salonsQuery.isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : !salonsQuery.data && (salonsQuery.isError || salonsQuery.isPaused) ? (
        <ListLoadError label="salons" onRetry={() => void salonsQuery.refetch()} />
      ) : salons.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-14 text-center">
          <h2 className="font-heading text-xl font-semibold text-ink">
            No Salons Match Your Filters
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Try expanding your search radius, clearing the price cap, or resetting filters.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {userLocation && radiusKm > 0 && (
              <Button onClick={() => { setRadiusKm(0); setPage(1); }}>
                Show All Distances
              </Button>
            )}
            <Button variant="outline" onClick={resetFilters}>
              Reset All Filters
            </Button>
          </div>
        </div>
      ) : viewMode === 'map' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SalonMap
              salons={salons}
              userLocation={userLocation}
              selectedSalonId={selectedMapSalonId}
              onSelectSalon={(s) => setSelectedMapSalonId(s.id)}
              heightClass="h-[540px]"
            />
          </div>
          <div className="space-y-4 lg:col-span-5 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
            {salons.map((salon) => (
              <SalonCard
                key={salon.id}
                salon={salon}
                isSelected={selectedMapSalonId === salon.id}
                onMouseEnter={() => setSelectedMapSalonId(salon.id)}
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {salons.map((salon) => (
              <SalonCard key={salon.id} salon={salon} />
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-6 text-xs text-ink-muted">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} salons)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default function SalonsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 pt-28">
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        }
      >
        <SalonDiscoveryContent />
      </Suspense>
      <Footer />
    </div>
  );
}
