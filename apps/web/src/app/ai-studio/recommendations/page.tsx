'use client';

import {
  FaceShapeCategory,
  HairLengthCategory,
  HairstyleCategory,
  HairstyleDto,
  HairTextureCategory,
  HairTypeCategory,
  MaintenanceLevel,
} from '@stylehub/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  CalendarCheck,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Scissors,
  Sparkles,
  Star,
  UserCheck,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { formatINR } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

function RecommendationsContent() {
  const searchParams = useSearchParams();
  const initialFaceShape = (searchParams.get('faceShape') as FaceShapeCategory) || FaceShapeCategory.OVAL;
  const initialHairstyle = searchParams.get('hairstyle') || '';

  const { user } = useAuth();
  const { toast } = useToast();

  const [faceShape, setFaceShape] = useState<FaceShapeCategory>(initialFaceShape);
  const [hairLength, setHairLength] = useState<HairLengthCategory>(HairLengthCategory.MEDIUM);
  const [hairTexture, setHairTexture] = useState<HairTextureCategory>(HairTextureCategory.STRAIGHT);
  const [hairType, setHairType] = useState<HairTypeCategory>(HairTypeCategory.MEDIUM);
  const [maintenance, setMaintenance] = useState<MaintenanceLevel>(MaintenanceLevel.LOW);
  const [preferredCategory, setPreferredCategory] = useState<HairstyleCategory | ''>('');
  const [preferredHairstyle, setPreferredHairstyle] = useState(initialHairstyle);

  // Salon matcher state
  const [selectedStyleName, setSelectedStyleName] = useState(initialHairstyle || 'Mid Fade');
  const [selectedStyleId, setSelectedStyleId] = useState(searchParams.get('hairstyleId') || '');
  const [cityFilter, setCityFilter] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState(25);

  const catalogQuery = useQuery({
    queryKey: ['ai-hairstyles-all'],
    queryFn: async () => (await apiClient.ai.listHairstyles()).data,
  });

  const catalog: HairstyleDto[] = catalogQuery.data ?? [];

  const styleRecMutation = useMutation({
    mutationFn: () =>
      apiClient.ai.recommendHairstyles({
        faceShape,
        hairLength,
        hairTexture,
        hairType,
        maintenance,
        preferredCategory: preferredCategory || undefined,
        preferredHairstyle: preferredHairstyle.trim() || undefined,
      }),
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Recommendation Error',
        message: err instanceof ApiClientError ? err.message : 'Unable to score hairstyles.',
      });
    },
  });

  const salonRecMutation = useMutation({
    mutationFn: (styleOverride?: { id?: string; name: string }) => {
      const targetName = styleOverride?.name || selectedStyleName;
      const matched = catalog.find(
        (s) =>
          s.slug === targetName ||
          s.name.toLowerCase() === targetName.toLowerCase() ||
          s.id === (styleOverride?.id || selectedStyleId),
      );
      return apiClient.ai.recommendSalons({
        hairstyleId: matched?.id || selectedStyleId || undefined,
        hairstyleName: matched?.name || targetName,
        city: cityFilter.trim() || undefined,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        radiusKm,
      });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Salon Matching Error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Sign in as a Customer to score live database salons.',
      });
    },
  });

  useEffect(() => {
    styleRecMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user && initialHairstyle) {
      salonRecMutation.mutate({ name: initialHairstyle, id: searchParams.get('hairstyleId') || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, initialHairstyle]);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast({ variant: 'error', title: 'Unavailable', message: 'Geolocation not supported in this browser.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast({ variant: 'success', title: 'Location Detected', message: 'Nearest salon distances updated.' });
      },
      () => {
        toast({ variant: 'info', title: 'Location Permission Denied', message: 'Use manual city search instead.' });
      },
      { timeout: 6000 },
    );
  };

  const styleRecs = styleRecMutation.data?.data.recommendations ?? [];
  const salonRecs = salonRecMutation.data?.data.recommendations ?? [];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div>
        <Badge variant="bronze" className="mb-2">
          <Compass className="h-3.5 w-3.5" />
          Personalized Styles &amp; Smart Salon Finder
        </Badge>
        <h1 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
          Intelligent Hairstyle &amp; Salon Recommendations
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Combine your facial proportions and hair preferences with live PostgreSQL salon availability, ratings, distance, and specialist experience.
        </p>
      </div>

      <AiStudioSubnav />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Preference Form */}
        <Card className="h-fit lg:col-span-4">
          <CardHeader>
            <CardTitle>Your Style Profile</CardTitle>
            <CardDescription>
              Tune preferences to update AI style recommendations and matching salon services.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Face Shape</Label>
              <select
                value={faceShape}
                onChange={(e) => setFaceShape(e.target.value as FaceShapeCategory)}
                className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
              >
                {Object.values(FaceShapeCategory).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  value={preferredCategory}
                  onChange={(e) => setPreferredCategory(e.target.value as HairstyleCategory | '')}
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
                >
                  <option value="">All Styles</option>
                  <option value={HairstyleCategory.MEN}>MEN</option>
                  <option value={HairstyleCategory.WOMEN}>WOMEN</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Hair Length</Label>
                <select
                  value={hairLength}
                  onChange={(e) => setHairLength(e.target.value as HairLengthCategory)}
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
                >
                  {Object.values(HairLengthCategory).map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Texture</Label>
                <select
                  value={hairTexture}
                  onChange={(e) => setHairTexture(e.target.value as HairTextureCategory)}
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
                >
                  {Object.values(HairTextureCategory).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Hair Type</Label>
                <select
                  value={hairType}
                  onChange={(e) => setHairType(e.target.value as HairTypeCategory)}
                  className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
                >
                  {Object.values(HairTypeCategory).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Maintenance Preference</Label>
              <select
                value={maintenance}
                onChange={(e) => setMaintenance(e.target.value as MaintenanceLevel)}
                className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
              >
                {Object.values(MaintenanceLevel).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>Preferred Keyword (Optional)</Label>
              <Input
                value={preferredHairstyle}
                onChange={(e) => setPreferredHairstyle(e.target.value)}
                placeholder="e.g. Fade, Crop, Waves"
              />
            </div>

            <Button
              className="w-full"
              disabled={styleRecMutation.isPending}
              onClick={() => styleRecMutation.mutate()}
            >
              {styleRecMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scoring Styles...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Recommend Hairstyles
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Hairstyle Recommendations + Live Smart Salon Matcher */}
        <div className="space-y-8 lg:col-span-8">
          {/* 1. Hairstyle Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Recommended Hairstyles</CardTitle>
              <CardDescription>
                Ranked cosmetic suggestions with tailored styling rationale and matching salon services.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {styleRecMutation.isPending && styleRecs.length === 0 ? (
                <Skeleton className="h-56" />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {styleRecs.map((item) => (
                    <div
                      key={item.hairstyle.id || item.hairstyle.slug}
                      className="flex flex-col justify-between rounded-2xl border border-line bg-elevated p-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3">
                          <img
                            src={item.hairstyle.previewImage}
                            alt={item.hairstyle.name}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-heading text-base font-semibold text-ink">
                                {item.hairstyle.name}
                              </h3>
                              <Badge variant="bronze" className="text-[10px]">
                                {item.suitabilityScore}% Match
                              </Badge>
                            </div>
                            <p className="text-[11px] text-ink-muted">
                              {item.hairstyle.category} · {item.hairstyle.hairLength} · {item.hairstyle.maintenance} MAINT
                            </p>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-ink-muted">
                          {item.explanation}
                        </p>

                        {item.relatedServices.length > 0 && (
                          <div className="rounded-xl border border-line bg-surface p-2.5 text-[11px]">
                            <p className="font-semibold text-ink">Matching Studio Services:</p>
                            {item.relatedServices.slice(0, 2).map((sv) => (
                              <p key={sv.id} className="mt-0.5 text-ink-muted">
                                {sv.name} · {sv.salonName} ({formatINR(sv.price)})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                        <Link href={`/ai-studio/hairstyle-try-on?style=${item.hairstyle.slug}`}>
                          <Button size="sm" variant="outline">
                            <Wand2 className="h-3.5 w-3.5" />
                            Try On
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedStyleName(item.hairstyle.name);
                            setSelectedStyleId(item.hairstyle.id);
                            if (user) {
                              salonRecMutation.mutate({
                                id: item.hairstyle.id,
                                name: item.hairstyle.name,
                              });
                            }
                          }}
                        >
                          <Compass className="h-3.5 w-3.5" />
                          Match Salons
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {styleRecMutation.data?.data.disclaimer && (
                <p className="text-[11px] text-ink-muted">
                  {styleRecMutation.data.data.disclaimer}
                </p>
              )}
            </CardContent>
          </Card>

          {/* 2. Smart Salon Recommendation Engine */}
          <Card>
            <CardHeader>
              <CardTitle>Smart Salon Matcher (Live PostgreSQL Data)</CardTitle>
              <CardDescription>
                Weighted scoring: Service Expertise (30%), Customer Rating (25%), Distance (20%), Live Availability (15%), Price Suitability (10%).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Target Hairstyle</Label>
                  <select
                    value={selectedStyleName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedStyleName(val);
                      const m = catalog.find((c) => c.name === val);
                      setSelectedStyleId(m?.id || '');
                    }}
                    className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-ink"
                  >
                    {catalog.length > 0 ? (
                      catalog.map((s) => (
                        <option key={s.id} value={s.name}>{s.name} ({s.category})</option>
                      ))
                    ) : (
                      <option value={selectedStyleName}>{selectedStyleName}</option>
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">City (Optional)</Label>
                  <Input
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                    placeholder="Mumbai, Bengaluru"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Radius (km)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value) || 25)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" size="sm" onClick={detectLocation}>
                  <LocateFixed className="h-3.5 w-3.5 text-champagne" />
                  {coords ? 'Location Active' : 'Use My Location'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!user || salonRecMutation.isPending}
                  onClick={() => salonRecMutation.mutate(undefined)}
                >
                  {salonRecMutation.isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Evaluating Real Salons...
                    </>
                  ) : (
                    <>
                      <Scissors className="h-3.5 w-3.5" />
                      Find Matching Salons
                    </>
                  )}
                </Button>
              </div>

              {!user && (
                <FeedbackBanner
                  type="info"
                  message="Sign in to evaluate live availability and save personalized salon recommendations."
                />
              )}

              {salonRecs.length > 0 && (
                <div className="space-y-4">
                  {salonRecs.map((rec) => (
                    <div
                      key={rec.salonId}
                      className="rounded-2xl border border-line bg-elevated p-5 transition-colors hover:border-champagne/45"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-heading text-xl font-semibold text-ink">
                              {rec.salonName}
                            </h3>
                            <Badge variant="bronze">
                              {rec.recommendationScore} / 100 Match
                            </Badge>
                            <Badge variant={rec.isOpenNow ? 'default' : 'outline'}>
                              {rec.isOpenNow ? 'Open Now' : 'Closed Right Now'}
                            </Badge>
                          </div>
                          <p className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-champagne" />
                              {rec.address}, {rec.city}
                              {rec.distanceKm !== null ? ` (${rec.distanceKm} km)` : ''}
                            </span>
                            <span className="inline-flex items-center gap-1 text-accent-ink">
                              <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
                              {rec.rating.toFixed(1)} ({rec.reviewCount} reviews)
                            </span>
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-xs text-ink-muted">Matched Service</p>
                          <p className="font-semibold text-ink">
                            {rec.matchingService.name}
                          </p>
                          <p className="text-sm font-bold text-accent-ink">
                            {formatINR(rec.matchingService.price)} · {rec.matchingService.durationMinutes} min
                          </p>
                        </div>
                      </div>

                      {/* Recommendation Reasons (Strict Verified Facts Only) */}
                      <div className="mt-4 rounded-xl border border-line bg-surface p-3.5 text-xs">
                        <p className="font-semibold text-ink">Why StyleHub Recommended This Salon:</p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-ink-muted">
                          {rec.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                        <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
                          <span className="rounded bg-elevated px-2 py-0.5 text-ink-muted">
                            Expertise: {rec.scoreBreakdown.expertise}%
                          </span>
                          <span className="rounded bg-elevated px-2 py-0.5 text-ink-muted">
                            Rating: {rec.scoreBreakdown.rating}%
                          </span>
                          <span className="rounded bg-elevated px-2 py-0.5 text-ink-muted">
                            Distance: {rec.scoreBreakdown.distance}%
                          </span>
                          <span className="rounded bg-elevated px-2 py-0.5 text-ink-muted">
                            Availability: {rec.scoreBreakdown.availability}%
                          </span>
                          <span className="rounded bg-elevated px-2 py-0.5 text-ink-muted">
                            Price Fit: {rec.scoreBreakdown.price}%
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link href={`/salons/${rec.salonId}`}>
                          <Button size="sm" variant="outline">
                            View Salon
                          </Button>
                        </Link>
                        {rec.topWorker && (
                          <Link href={`/salons/${rec.salonId}#workers`}>
                            <Button size="sm" variant="outline">
                              <UserCheck className="h-3.5 w-3.5" />
                              Worker: {rec.topWorker.name}
                            </Button>
                          </Link>
                        )}
                        <Link href={`/salons/${rec.salonId}#services`}>
                          <Button size="sm" variant="outline">
                            View Services
                          </Button>
                        </Link>
                        <Link
                          href={`/book?salonId=${encodeURIComponent(rec.salonId)}&serviceId=${encodeURIComponent(rec.matchingService.id)}${rec.topWorker ? `&workerId=${encodeURIComponent(rec.topWorker.id)}` : ''}${rec.nextAvailableDate ? `&date=${encodeURIComponent(rec.nextAvailableDate)}` : ''}${rec.nextAvailableSlot ? `&time=${encodeURIComponent(rec.nextAvailableSlot)}` : ''}&hairstyleId=${encodeURIComponent(selectedStyleId || '')}&styleName=${encodeURIComponent(selectedStyleName)}`}
                        >
                          <Button size="sm">
                            <CalendarCheck className="h-3.5 w-3.5" />
                            Book Appointment
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export default function RecommendationsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 pt-28"><Skeleton className="h-96" /></div>}>
        <RecommendationsContent />
      </Suspense>
      <Footer />
    </div>
  );
}
