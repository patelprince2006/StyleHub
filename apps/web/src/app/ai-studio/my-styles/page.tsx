'use client';

import { AIStyleResultDto, FaceAnalysisDto } from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookmarkCheck,
  CalendarCheck,
  Columns,
  Download,
  Heart,
  ScanFace,
  Trash2,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatDate } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

export default function MyAiStylesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [compareIds, setCompareIds] = useState<string[]>([]);

  const savedStylesQuery = useQuery({
    queryKey: ['ai-saved-styles'],
    queryFn: async () => (await apiClient.ai.listSavedStyles()).data,
    enabled: Boolean(user),
  });

  const analysesQuery = useQuery({
    queryKey: ['ai-analyses'],
    queryFn: async () => (await apiClient.ai.listMyAnalyses()).data,
    enabled: Boolean(user),
  });

  const toggleFavMutation = useMutation({
    mutationFn: (id: string) => apiClient.ai.toggleStyleFavorite(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-saved-styles'] });
    },
  });

  const deleteStyleMutation = useMutation({
    mutationFn: (id: string) => apiClient.ai.deleteSavedStyle(id),
    onSuccess: async (_, deletedId) => {
      setCompareIds((prev) => prev.filter((item) => item !== deletedId));
      await queryClient.invalidateQueries({ queryKey: ['ai-saved-styles'] });
      toast({
        variant: 'info',
        title: 'AI Style Removed',
        message: 'Saved hairstyle preview permanently deleted.',
      });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Delete Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to delete saved style.',
      });
    },
  });

  const deleteAnalysisMutation = useMutation({
    mutationFn: (id: string) => apiClient.ai.deleteAnalysis(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['ai-analyses'] });
      toast({
        variant: 'info',
        title: 'Analysis Deleted',
        message: 'Face shape record and optional image reference removed.',
      });
    },
  });

  const savedStyles: AIStyleResultDto[] = savedStylesQuery.data ?? [];
  const analyses: FaceAnalysisDto[] = analysesQuery.data ?? [];
  const compareItems = savedStyles.filter((s) => compareIds.includes(s.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div>
          <Badge variant="bronze" className="mb-2">
            <BookmarkCheck className="h-3.5 w-3.5" />
            Private Style Lookbook &amp; History
          </Badge>
          <h1 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
            My AI Styles
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Compare saved hairstyle previews side by side, book your favorite cut directly, or delete any personal image data with one click.
          </p>
        </div>

        <AiStudioSubnav />

        {!user ? (
          <FeedbackBanner
            type="info"
            message="Please sign in with your Customer account to view, compare, or manage your saved AI style previews."
          />
        ) : (
          <div className="space-y-8">
            {/* Side-by-Side Comparison Panel */}
            {compareItems.length > 0 && (
              <Card className="border-champagne/40">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Columns className="h-4 w-4 text-champagne" />
                      Side-by-Side Preview Comparison ({compareItems.length}/2)
                    </CardTitle>
                    <CardDescription>
                      Select up to 2 saved styles below to compare before booking.
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
                    Clear Selection
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-6 sm:grid-cols-2">
                    {compareItems.map((item) => (
                      <div key={item.id} className="space-y-2 rounded-2xl border border-line bg-elevated p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-heading text-lg font-semibold text-ink">
                            {item.hairstyleNameSnapshot}
                          </span>
                          <Badge variant="outline">{item.providerMode}</Badge>
                        </div>
                        <img
                          src={item.generatedImageReference}
                          alt={item.hairstyleNameSnapshot}
                          className="aspect-[3/4] max-h-80 w-full rounded-xl object-cover"
                        />
                        <Link
                          href={`/ai-studio/recommendations?hairstyle=${encodeURIComponent(item.hairstyle?.slug || item.hairstyleNameSnapshot)}&hairstyleId=${encodeURIComponent(item.hairstyleId)}`}
                          className="block pt-1"
                        >
                          <Button className="w-full" size="sm">
                            <CalendarCheck className="h-3.5 w-3.5" />
                            Book Salons for This Style
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Saved Hairstyle Try-On Results */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-2xl font-semibold text-ink">
                  Saved Hairstyle Previews ({savedStyles.length})
                </h2>
                <Link href="/ai-studio/hairstyle-try-on">
                  <Button size="sm">
                    <Wand2 className="h-3.5 w-3.5" />
                    New Try-On
                  </Button>
                </Link>
              </div>

              {savedStylesQuery.isLoading ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <Skeleton className="h-72" />
                  <Skeleton className="h-72" />
                  <Skeleton className="h-72" />
                </div>
              ) : savedStyles.length === 0 ? (
                <Card>
                  <CardContent className="p-10 text-center">
                    <Wand2 className="mx-auto h-8 w-8 text-champagne" />
                    <p className="mt-3 font-medium text-ink">No saved AI style previews yet</p>
                    <p className="mt-1 text-sm text-ink-muted">
                      Generate a hairstyle try-on and click Save Result to keep it here for booking or comparison.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {savedStyles.map((item) => {
                    const isComparing = compareIds.includes(item.id);
                    return (
                      <Card key={item.id} className={cn(isComparing && 'border-champagne')}>
                        <div className="relative h-64 overflow-hidden rounded-t-2xl bg-elevated">
                          <img
                            src={item.generatedImageReference}
                            alt={item.hairstyleNameSnapshot}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => toggleFavMutation.mutate(item.id)}
                            aria-label="Toggle favorite style"
                            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white hover:bg-black/75"
                          >
                            <Heart
                              className={cn(
                                'h-4 w-4',
                                item.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white',
                              )}
                            />
                          </button>
                        </div>
                        <CardContent className="space-y-3 p-4">
                          <div>
                            <h3 className="font-heading text-lg font-semibold text-ink">
                              {item.hairstyleNameSnapshot}
                            </h3>
                            <p className="text-xs text-ink-muted">
                              Saved {formatDate(item.createdAt)} · {item.providerMode}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant={isComparing ? 'default' : 'outline'}
                              onClick={() => toggleCompare(item.id)}
                            >
                              <Columns className="h-3.5 w-3.5" />
                              {isComparing ? 'Comparing' : 'Compare'}
                            </Button>

                            <a
                              href={item.generatedImageReference}
                              download={`stylehub-${item.hairstyleNameSnapshot.toLowerCase().replace(/\s+/g, '-')}.jpg`}
                            >
                              <Button size="sm" variant="outline">
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                            </a>

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={deleteStyleMutation.isPending}
                              onClick={() => deleteStyleMutation.mutate(item.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                            </Button>
                          </div>

                          <Link
                            href={`/ai-studio/recommendations?hairstyle=${encodeURIComponent(item.hairstyle?.slug || item.hairstyleNameSnapshot)}&hairstyleId=${encodeURIComponent(item.hairstyleId)}`}
                            className="block"
                          >
                            <Button size="sm" className="w-full">
                              <CalendarCheck className="h-3.5 w-3.5" />
                              Book Salon for This Style
                            </Button>
                          </Link>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Saved Face Shape Analyses */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-2xl font-semibold text-ink">
                  Face Shape Analysis History ({analyses.length})
                </h2>
                <Link href="/ai-studio/face-analysis">
                  <Button variant="outline" size="sm">
                    <ScanFace className="h-3.5 w-3.5" />
                    New Face Scan
                  </Button>
                </Link>
              </div>

              {analyses.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-sm text-ink-muted">
                    No face shape analyses saved yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {analyses.map((a) => {
                    const shape = a.correctedFaceShape || a.estimatedFaceShape;
                    return (
                      <Card key={a.id}>
                        <CardContent className="flex items-center justify-between gap-3 p-4">
                          <div className="flex items-center gap-3">
                            {a.imageReference ? (
                              <img
                                src={a.imageReference}
                                alt={shape}
                                className="h-14 w-14 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-elevated text-champagne">
                                <ScanFace className="h-6 w-6" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-ink">{shape} Face Shape</p>
                              <p className="text-xs text-ink-muted">
                                Confidence {Math.round(a.confidence * 100)}%
                                {a.createdAt ? ` · ${formatDate(a.createdAt)}` : ''}
                              </p>
                              <Link
                                href={`/ai-studio/recommendations?faceShape=${shape}`}
                                className="text-xs font-medium text-accent-ink hover:underline"
                              >
                                View matching styles &rarr;
                              </Link>
                            </div>
                          </div>
                          {a.id && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={deleteAnalysisMutation.isPending}
                              onClick={() => deleteAnalysisMutation.mutate(a.id!)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
