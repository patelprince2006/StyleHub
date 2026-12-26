'use client';

import { FaceAnalysisDto, FaceShapeCategory } from '@stylehub/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Compass,
  Loader2,
  ScanFace,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { PortraitUploadResult, PortraitUploadStudio } from '@/components/ai/PortraitUploadStudio';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

export default function FaceAnalysisPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [portrait, setPortrait] = useState<PortraitUploadResult | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [analysis, setAnalysis] = useState<FaceAnalysisDto | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: () => {
      if (!portrait) throw new Error('Upload a portrait photo first.');
      return apiClient.ai.analyzeFace({
        file: portrait.file,
        consentGranted,
        saveToHistory,
        imageReference: saveToHistory ? portrait.previewDataUrl : undefined,
      });
    },
    onSuccess: async (res) => {
      setAnalysis(res.data);
      await queryClient.invalidateQueries({ queryKey: ['ai-analyses'] });
      toast({
        variant: 'success',
        title: 'Face Proportions Estimated',
        message: `Estimated shape: ${res.data.estimatedFaceShape} (${Math.round(res.data.confidence * 100)}% confidence).`,
      });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Analysis Failed',
        message:
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Could not analyze photo.',
      });
    },
  });

  const correctShapeMutation = useMutation({
    mutationFn: (shape: FaceShapeCategory) =>
      apiClient.ai.correctFaceAnalysis(analysis!.id!, { correctedFaceShape: shape }),
    onSuccess: (res, shape) => {
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              correctedFaceShape: shape,
              recommendedHairstyles: res.data.recommendedHairstyles ?? prev.recommendedHairstyles,
            }
          : null,
      );
      toast({
        variant: 'info',
        title: 'Face Shape Updated',
        message: `Updated your preferred shape to ${shape}.`,
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.ai.deleteAnalysis(analysis!.id!),
    onSuccess: () => {
      setAnalysis(null);
      toast({
        variant: 'info',
        title: 'Analysis Deleted',
        message: 'Face analysis data removed from your account.',
      });
    },
  });

  const activeShape = analysis?.correctedFaceShape || analysis?.estimatedFaceShape || null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div>
          <Badge variant="bronze" className="mb-2">
            <ScanFace className="h-3.5 w-3.5" />
            Computer Vision Facial Proportions
          </Badge>
          <h1 className="font-heading text-3xl font-bold text-ink sm:text-4xl">
            Face Shape Analysis &amp; Landmarks
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Measure approximate forehead, cheekbone, jawline, and facial length ratios for cosmetic hairstyle pairing. Not a medical or biometric identity assessment.
          </p>
        </div>

        <AiStudioSubnav />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Upload Column */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Portrait Input</CardTitle>
              <CardDescription>
                Use a centered, evenly lit portrait for reliable facial landmark geometry.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PortraitUploadStudio
                consentGranted={consentGranted}
                onConsentChange={setConsentGranted}
                onPortraitReady={setPortrait}
              />

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  onChange={(e) => setSaveToHistory(e.target.checked)}
                  className="h-4 w-4 accent-champagne"
                />
                <span>Also save portrait reference inside My AI Styles history</span>
              </label>

              {!user && (
                <FeedbackBanner
                  type="info"
                  message="Please sign in to run authenticated face shape detection."
                />
              )}

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!user || !portrait || !consentGranted || analyzeMutation.isPending}
                onClick={() => analyzeMutation.mutate()}
              >
                {analyzeMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Detecting Landmarks...
                  </>
                ) : (
                  <>
                    <ScanFace className="h-4 w-4" />
                    Analyze Face Shape
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Results Column */}
          <div className="space-y-6 lg:col-span-7">
            {!analysis ? (
              <Card className="flex min-h-[420px] items-center justify-center">
                <CardContent className="max-w-md space-y-3 py-12 text-center">
                  <ScanFace className="mx-auto h-10 w-10 text-champagne" />
                  <h2 className="font-heading text-xl font-semibold text-ink">
                    Awaiting Portrait Upload
                  </h2>
                  <p className="text-sm text-ink-muted">
                    Upload a JPG, PNG, or WebP photo and confirm privacy consent to visualize landmark coordinates and tailored hairstyle picks.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                    <div>
                      <Badge variant="bronze" className="mb-1.5">
                        {analysis.isDemoMode ? 'Estimated Proportions Mode' : 'Facial Landmark Analysis'}
                      </Badge>
                      <CardTitle className="text-2xl">
                        Detected Face Shape: {activeShape}
                      </CardTitle>
                      <CardDescription>
                        Model Confidence: {Math.round(analysis.confidence * 100)}%
                        {analysis.correctedFaceShape
                          ? ` (Manually set from ${analysis.estimatedFaceShape})`
                          : ''}
                      </CardDescription>
                    </div>
                    {analysis.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate()}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        Delete Record
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-6 md:grid-cols-2">
                      {/* Uploaded Image with SVG Landmark Overlay */}
                      {portrait && (
                        <div className="relative mx-auto aspect-[3/4] w-full max-w-xs overflow-hidden rounded-2xl border border-line bg-canvas">
                          <img
                            src={portrait.previewDataUrl}
                            alt="Face landmark overlay"
                            className="h-full w-full object-contain"
                          />
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 h-full w-full"
                          >
                            {/* Landmark points */}
                            {analysis.landmarks.map((pt) => (
                              <circle
                                key={pt.name}
                                cx={pt.x * 100}
                                cy={pt.y * 100}
                                r={1.6}
                                fill="#C9A46A"
                                stroke="#08090D"
                                strokeWidth={0.4}
                              />
                            ))}
                          </svg>
                        </div>
                      )}

                      {/* Proportion Telemetry */}
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="rounded-xl border border-line bg-elevated p-3">
                            <p className="text-ink-muted">Face Length</p>
                            <p className="mt-0.5 font-semibold text-ink">
                              {analysis.measurements.faceLengthPx} px
                            </p>
                          </div>
                          <div className="rounded-xl border border-line bg-elevated p-3">
                            <p className="text-ink-muted">Forehead Width</p>
                            <p className="mt-0.5 font-semibold text-ink">
                              {analysis.measurements.foreheadWidthPx} px
                            </p>
                          </div>
                          <div className="rounded-xl border border-line bg-elevated p-3">
                            <p className="text-ink-muted">Cheekbone Width</p>
                            <p className="mt-0.5 font-semibold text-ink">
                              {analysis.measurements.cheekboneWidthPx} px
                            </p>
                          </div>
                          <div className="rounded-xl border border-line bg-elevated p-3">
                            <p className="text-ink-muted">Jawline Width</p>
                            <p className="mt-0.5 font-semibold text-ink">
                              {analysis.measurements.jawlineWidthPx} px
                            </p>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-line bg-elevated p-3.5 text-xs leading-relaxed text-ink-muted">
                          <p className="font-semibold text-ink">Proportion Breakdown</p>
                          <p className="mt-1">{analysis.explanation}</p>
                          <p className="mt-1.5 text-[11px] text-accent-ink">
                            Uncertainty Note: {analysis.uncertaintyNote}
                          </p>
                        </div>

                        <p className="text-[11px] text-ink-muted">{analysis.disclaimer}</p>
                      </div>
                    </div>

                    {/* Manual Face Shape Correction */}
                    {analysis.id && (
                      <div className="space-y-2 border-t border-line pt-4">
                        <p className="text-xs font-semibold text-ink">
                          Prefer to refine manually? Select your face shape:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.values(FaceShapeCategory).map((shape) => (
                            <Button
                              key={shape}
                              type="button"
                              size="sm"
                              variant={activeShape === shape ? 'default' : 'outline'}
                              disabled={correctShapeMutation.isPending}
                              onClick={() => correctShapeMutation.mutate(shape)}
                            >
                              {activeShape === shape && (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              {shape}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recommended Hairstyles for Detected Face Shape */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Recommended Hairstyles for {activeShape}</CardTitle>
                      <CardDescription>
                        Preview any recommendation directly in Virtual Try-On or explore matching salons.
                      </CardDescription>
                    </div>
                    <Link href={`/ai-studio/recommendations?faceShape=${activeShape}`}>
                      <Button size="sm" variant="outline">
                        <Compass className="h-3.5 w-3.5" />
                        Full Recommender
                      </Button>
                    </Link>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {analysis.recommendedHairstyles.map((style) => (
                        <div
                          key={style.slug}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-elevated p-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={style.previewImage}
                              alt={style.name}
                              className="h-14 w-14 rounded-xl object-cover"
                            />
                            <div>
                              <p className="font-semibold text-ink">{style.name}</p>
                              <p className="text-xs text-ink-muted">
                                {style.category} · {style.hairLength}
                              </p>
                            </div>
                          </div>
                          <Link href={`/ai-studio/hairstyle-try-on?style=${style.slug}`}>
                            <Button size="sm" variant="outline">
                              <Wand2 className="h-3.5 w-3.5" />
                              Try On
                            </Button>
                          </Link>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
