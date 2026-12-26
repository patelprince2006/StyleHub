'use client';

import {
  HairLengthCategory,
  HairstyleCategory,
  HairstyleDto,
  HairTextureCategory,
  HairTypeCategory,
  TryOnJobDto,
  UserRole,
} from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Check,
  Compass,
  Download,
  Loader2,
  MoveHorizontal,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { PortraitUploadResult, PortraitUploadStudio } from '@/components/ai/PortraitUploadStudio';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

function HairstyleTryOnContent() {
  const searchParams = useSearchParams();
  const initialStyle = searchParams.get('style') || '';

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [portrait, setPortrait] = useState<PortraitUploadResult | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('');
  const [hairLength, setHairLength] = useState<string>('');
  const [hairTexture, setHairTexture] = useState<string>('');
  const [hairType, setHairType] = useState<string>('');
  const [selectedStyle, setSelectedStyle] = useState<HairstyleDto | null>(null);

  const [activeJob, setActiveJob] = useState<TryOnJobDto | null>(null);
  const [compareMode, setCompareMode] = useState<'slider' | 'side-by-side'>('slider');
  const [sliderPos, setSliderPos] = useState(52);
  const [savedFlag, setSavedFlag] = useState(false);

  const hairstylesQuery = useQuery({
    queryKey: ['ai-hairstyles', search, category, hairLength, hairTexture, hairType],
    queryFn: async () =>
      (
        await apiClient.ai.listHairstyles({
          search: search || undefined,
          category: category || undefined,
          hairLength: hairLength || undefined,
          hairTexture: hairTexture || undefined,
          hairType: hairType || undefined,
        })
      ).data,
  });

  const hairstyles = useMemo(() => hairstylesQuery.data ?? [], [hairstylesQuery.data]);

  useEffect(() => {
    if (hairstyles.length === 0) return;
    if (initialStyle) {
      const matched = hairstyles.find(
        (s) => s.slug === initialStyle || s.id === initialStyle,
      );
      if (matched) {
        setSelectedStyle(matched);
        return;
      }
    }
    if (!selectedStyle) {
      setSelectedStyle(hairstyles[0]);
    }
  }, [hairstyles, initialStyle, selectedStyle]);

  // Poll active background job until COMPLETED or FAILED
  useEffect(() => {
    if (!activeJob || activeJob.status === 'COMPLETED' || activeJob.status === 'FAILED') {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const res = await apiClient.ai.getTryOnJob(activeJob.jobId);
        setActiveJob(res.data);
        if (res.data.status === 'COMPLETED') {
          toast({
            variant: 'success',
            title: 'Hairstyle Preview Ready',
            message: `${res.data.hairstyleName} generated successfully.`,
          });
        } else if (res.data.status === 'FAILED') {
          toast({
            variant: 'error',
            title: 'Generation Failed',
            message: res.data.errorMessage || 'Could not generate hairstyle preview.',
          });
        }
      } catch {
        clearInterval(timer);
      }
    }, 450);

    return () => clearInterval(timer);
  }, [activeJob, toast]);

  const tryOnMutation = useMutation({
    mutationFn: () => {
      if (!portrait) throw new Error('Please upload a portrait photo first.');
      if (!selectedStyle) throw new Error('Please select a hairstyle first.');
      return apiClient.ai.startTryOn({
        file: portrait.file,
        hairstyleId: selectedStyle.slug,
        consentGranted,
      });
    },
    onSuccess: (res) => {
      setSavedFlag(false);
      setActiveJob(res.data);
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Try-On Failed',
        message:
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Unable to start AI try-on.',
      });
    },
  });

  const saveStyleMutation = useMutation({
    mutationFn: () => {
      if (!activeJob?.generatedImageDataUrl || !selectedStyle) {
        throw new Error('Generate a hairstyle preview before saving.');
      }
      return apiClient.ai.saveStyleResult({
        hairstyleId: selectedStyle.id,
        hairstyleNameSnapshot: selectedStyle.name,
        sourceImageReference: portrait?.previewDataUrl || null,
        generatedImageReference: activeJob.generatedImageDataUrl,
        jobId: activeJob.jobId,
        providerMode: activeJob.providerMode,
        isFavorite: false,
      });
    },
    onSuccess: async () => {
      setSavedFlag(true);
      await queryClient.invalidateQueries({ queryKey: ['ai-saved-styles'] });
      toast({
        variant: 'success',
        title: 'Saved to My AI Styles',
        message: `${selectedStyle?.name} added to your personal AI style history.`,
      });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Could Not Save',
        message: err instanceof ApiClientError ? err.message : 'Sign in as a Customer to save results.',
      });
    },
  });

  const handleDownload = () => {
    if (!activeJob?.generatedImageDataUrl || !selectedStyle) return;
    const link = document.createElement('a');
    link.href = activeJob.generatedImageDataUrl;
    link.download = `stylehub-${selectedStyle.slug}-preview.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div>
        <Badge variant="bronze" className="mb-2">
          <Wand2 className="h-3.5 w-3.5" />
          Virtual Hairstyle Try-On Studio
        </Badge>
        <h1 className="font-heading text-3xl font-bold text-ink sm:text-4xl">
          Preview Hairstyles on Your Portrait
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Upload &amp; frame your portrait, pick from 19 Men &amp; Women haircuts, compare before/after, and find verified salons offering that cut.
        </p>
      </div>

      <AiStudioSubnav />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Portrait Upload + Selected Style Controls */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>1. Upload &amp; Frame Portrait</CardTitle>
              <CardDescription>
                Supports JPG, PNG, WebP (200x200px min, up to 8MB). Crop &amp; rotate locally before AI processing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PortraitUploadStudio
                consentGranted={consentGranted}
                onConsentChange={setConsentGranted}
                onPortraitReady={setPortrait}
              />

              {!user && (
                <FeedbackBanner
                  type="info"
                  message="Sign in as a Customer to run Virtual Try-On and save previews privately to your account."
                />
              )}

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={
                  !user ||
                  !portrait ||
                  !selectedStyle ||
                  !consentGranted ||
                  tryOnMutation.isPending ||
                  activeJob?.status === 'QUEUED' ||
                  activeJob?.status === 'PROCESSING'
                }
                onClick={() => tryOnMutation.mutate()}
              >
                {tryOnMutation.isPending ||
                activeJob?.status === 'QUEUED' ||
                activeJob?.status === 'PROCESSING' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing {selectedStyle?.name} ({activeJob?.progress ?? 15}%)...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {selectedStyle?.name || 'Hairstyle'} Preview
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Before / After Comparison Output */}
          {activeJob && (
            <Card className="border-champagne/40">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    Result: {activeJob.hairstyleName}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {activeJob.providerLabel}
                  </CardDescription>
                </div>
                {activeJob.status === 'COMPLETED' && (
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant={compareMode === 'slider' ? 'default' : 'outline'}
                      onClick={() => setCompareMode('slider')}
                    >
                      Slider
                    </Button>
                    <Button
                      size="sm"
                      variant={compareMode === 'side-by-side' ? 'default' : 'outline'}
                      onClick={() => setCompareMode('side-by-side')}
                    >
                      Side by Side
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {(activeJob.status === 'QUEUED' || activeJob.status === 'PROCESSING') && (
                  <div className="space-y-3 py-8 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-champagne" />
                    <p className="text-sm font-medium text-ink">
                      Detecting facial landmarks &amp; preserving identity...
                    </p>
                    <div className="mx-auto h-2 w-full max-w-xs overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full w-full origin-left transform-gpu bg-champagne transition-transform duration-300 will-change-transform"
                        style={{ transform: `scaleX(${Math.max(0, Math.min(100, activeJob.progress)) / 100})` }}
                      />
                    </div>
                  </div>
                )}

                {activeJob.status === 'FAILED' && (
                  <FeedbackBanner
                    type="error"
                    message={activeJob.errorMessage || 'Generation failed.'}
                  />
                )}

                {activeJob.status === 'COMPLETED' &&
                  activeJob.generatedImageDataUrl &&
                  portrait && (
                    <>
                      {compareMode === 'slider' ? (
                        <div className="space-y-2">
                          <div className="relative mx-auto aspect-[3/4] max-h-96 overflow-hidden rounded-2xl border border-line bg-canvas">
                            <img
                              src={activeJob.generatedImageDataUrl}
                              alt={`Generated ${activeJob.hairstyleName}`}
                              className="h-full w-full object-contain"
                            />
                            <div
                              className="absolute inset-0 overflow-hidden"
                              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                            >
                              <img
                                src={portrait.previewDataUrl}
                                alt="Original portrait"
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div
                              className="pointer-events-none absolute inset-y-0 w-0.5 bg-champagne"
                              style={{ left: `${sliderPos}%` }}
                            >
                              <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-champagne bg-surface text-champagne shadow">
                                <MoveHorizontal className="h-4 w-4" />
                              </div>
                            </div>
                            <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              Original
                            </span>
                            <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-[#E8D4B0]">
                              {activeJob.hairstyleName}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={sliderPos}
                            onChange={(e) => setSliderPos(Number(e.target.value))}
                            className="w-full accent-champagne"
                          />
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <p className="text-center text-xs font-medium text-ink-muted">
                              Original Photo
                            </p>
                            <img
                              src={portrait.previewDataUrl}
                              alt="Original"
                              className="aspect-[3/4] w-full rounded-xl border border-line object-cover"
                            />
                          </div>
                          <div className="space-y-1">
                            <p className="text-center text-xs font-medium text-accent-ink">
                              {activeJob.hairstyleName}
                            </p>
                            <img
                              src={activeJob.generatedImageDataUrl}
                              alt={activeJob.hairstyleName}
                              className="aspect-[3/4] w-full rounded-xl border border-champagne/40 object-cover"
                            />
                          </div>
                        </div>
                      )}

                      {activeJob.identityPreservedNote && (
                        <p className="text-[11px] text-ink-muted">
                          {activeJob.identityPreservedNote}
                        </p>
                      )}

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {user?.role === UserRole.CUSTOMER && (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={savedFlag || saveStyleMutation.isPending}
                            onClick={() => saveStyleMutation.mutate()}
                          >
                            {savedFlag ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-500" />
                                Saved to Vault
                              </>
                            ) : (
                              <>
                                <Bookmark className="h-4 w-4 text-champagne" />
                                Save Result
                              </>
                            )}
                          </Button>
                        )}
                        <Button type="button" variant="outline" onClick={handleDownload}>
                          <Download className="h-4 w-4" />
                          Download Preview
                        </Button>
                      </div>

                      {selectedStyle && (
                        <Link
                          href={`/ai-studio/recommendations?hairstyle=${encodeURIComponent(selectedStyle.slug)}&hairstyleId=${encodeURIComponent(selectedStyle.id)}`}
                          className="block"
                        >
                          <Button className="w-full">
                            <Compass className="h-4 w-4" />
                            Find Salon for This Style
                          </Button>
                        </Link>
                      )}
                    </>
                  )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Filterable Hairstyle Catalog */}
        <div className="space-y-5 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>2. Select a Hairstyle ({hairstyles.length})</CardTitle>
              <CardDescription>
                Filter Men (11 styles) and Women (8 styles) by length, texture, hair type, or keyword.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative sm:col-span-2 lg:col-span-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search cut..."
                    className="pl-9"
                  />
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink"
                >
                  <option value="">All Categories</option>
                  {Object.values(HairstyleCategory).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={hairLength}
                  onChange={(e) => setHairLength(e.target.value)}
                  className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink"
                >
                  <option value="">Any Length</option>
                  {Object.values(HairLengthCategory).map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  value={hairTexture}
                  onChange={(e) => setHairTexture(e.target.value)}
                  className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink"
                >
                  <option value="">Any Texture</option>
                  {Object.values(HairTextureCategory).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  value={hairType}
                  onChange={(e) => setHairType(e.target.value)}
                  className="h-10 rounded-xl border border-line bg-elevated px-3 text-xs text-ink"
                >
                  <option value="">Any Hair Type</option>
                  {Object.values(HairTypeCategory).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {hairstylesQuery.isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-44" />
                  <Skeleton className="h-44" />
                </div>
              ) : hairstyles.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-muted">
                  No hairstyles matched the current filters. Try resetting length or texture.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {hairstyles.map((style) => {
                    const isSelected = selectedStyle?.id === style.id;
                    return (
                      <div
                        key={style.id}
                        onClick={() => setSelectedStyle(style)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedStyle(style);
                          }
                        }}
                        className={cn(
                          'flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-3.5 transition-all',
                          isSelected
                            ? 'border-champagne bg-champagne/10 ring-1 ring-champagne/50'
                            : 'border-line bg-elevated hover:border-champagne/40',
                        )}
                      >
                        <div className="flex gap-3.5">
                          <img
                            src={style.previewImage}
                            alt={style.name}
                            className="h-20 w-20 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-heading text-base font-semibold text-ink">
                                {style.name}
                              </h3>
                              <Badge variant="outline" className="shrink-0 text-[10px]">
                                {style.category}
                              </Badge>
                            </div>
                            <p className="line-clamp-2 text-xs text-ink-muted">
                              {style.description}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-1">
                              <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                                {style.hairLength}
                              </span>
                              <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                                {style.hairTexture}
                              </span>
                              <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] text-accent-ink">
                                {style.maintenance} MAINT
                              </span>
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-xs">
                            <span className="font-semibold text-accent-ink">
                              Selected Style
                            </span>
                            <Link
                              href={`/ai-studio/recommendations?hairstyle=${encodeURIComponent(style.slug)}&hairstyleId=${encodeURIComponent(style.id)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-medium text-ink underline hover:text-accent-ink"
                            >
                              Find Salon for This Style &rarr;
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export default function HairstyleTryOnPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 pt-28"><Skeleton className="h-96" /></div>}>
        <HairstyleTryOnContent />
      </Suspense>
      <Footer />
    </div>
  );
}
