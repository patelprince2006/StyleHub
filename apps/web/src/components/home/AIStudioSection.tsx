'use client';

import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  MoveHorizontal,
  ScanFace,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Reveal } from '@/components/animations/Reveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AI_SAMPLE_MODELS,
  HAIRSTYLES,
  HairstyleItem,
} from '@/data/showcase-data';
import { cn } from '@/lib/utils';

interface AIStudioSectionProps {
  selectedStyleId: string;
  onSelectStyle: (style: HairstyleItem) => void;
}

export function AIStudioSection({
  selectedStyleId,
  onSelectStyle,
}: AIStudioSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [activeModelIndex, setActiveModelIndex] = useState(0);
  const [sliderPos, setSliderPos] = useState(54);
  const [isScanning, setIsScanning] = useState(false);

  const selectedStyle =
    HAIRSTYLES.find((s) => s.id === selectedStyleId) || HAIRSTYLES[0];
  const activeModel = AI_SAMPLE_MODELS[activeModelIndex];

  const beforeSrc = uploadedPreview || activeModel.beforeImage;
  const afterSrc = uploadedPreview || selectedStyle.image;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedPreview(reader.result);
        setUploadedFileName(file.name);
        triggerScan();
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerScan = () => {
    setIsScanning(true);
    setTimeout(() => setIsScanning(false), 1600);
  };

  return (
    <section
      id="ai-studio"
      className="relative overflow-hidden border-t border-line bg-surface py-20 sm:py-28"
    >
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(201,164,106,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(201,164,106,0.4) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <Badge variant="bronze" className="px-3.5 py-1">
                <ScanFace className="h-3.5 w-3.5" />
                AI Hairstyle Studio
              </Badge>
              <h2 className="font-heading text-3xl font-semibold uppercase tracking-tight text-ink sm:text-5xl">
                YOUR NEXT LOOK{' '}
                <span className="normal-case text-accent-ink">
                  STARTS HERE.
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Upload a portrait, review facial proportion guidance, and slide between original and styled looks before booking.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link href="/ai-studio/hairstyle-try-on">
                <Button>
                  <Sparkles className="h-4 w-4" />
                  Launch Full AI Try-On
                </Button>
              </Link>
              <Link href="/ai-studio/face-analysis">
                <Button variant="outline">
                  <ScanFace className="h-4 w-4" />
                  Analyze Face Shape
                </Button>
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Console */}
          <Reveal className="lg:col-span-5" delay={0.04}>
            <div className="flex h-full flex-col justify-between gap-6 rounded-3xl border border-line bg-elevated p-6 sm:p-7">
              <div className="space-y-6">
                {/* 1. Upload / Sample Photo Picker */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
                      01 · Portrait Input
                    </span>
                    {uploadedFileName && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedPreview(null);
                          setUploadedFileName(null);
                        }}
                        className="text-xs text-champagne hover:underline"
                      >
                        Reset to studio model
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 border-dashed border-champagne/45 bg-surface hover:border-champagne"
                    >
                      <Upload className="h-4 w-4 text-champagne" />
                      {uploadedFileName ? 'Replace Photo' : 'Upload Your Photo'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={triggerScan}
                      className="shrink-0"
                    >
                      <Camera className="h-4 w-4 text-champagne" />
                      Analyze Look
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {AI_SAMPLE_MODELS.map((model, idx) => (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          setUploadedPreview(null);
                          setUploadedFileName(null);
                          setActiveModelIndex(idx);
                          triggerScan();
                        }}
                        className={cn(
                          'flex items-center gap-2 rounded-xl border p-1.5 text-left transition-colors',
                          !uploadedPreview && activeModelIndex === idx
                            ? 'border-champagne bg-champagne/10'
                            : 'border-line bg-surface hover:border-line-strong',
                        )}
                      >
                        <img
                          src={model.beforeImage}
                          alt={model.label}
                          className="h-8 w-8 shrink-0 rounded-lg object-cover"
                        />
                        <span className="text-[11px] font-medium text-ink">
                          {model.label.replace('Studio Profile ', 'Model ')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Hairstyle Selection */}
                <div className="space-y-3 border-t border-line pt-5">
                  <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
                    02 · Select Target Cut
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {HAIRSTYLES.map((style) => {
                      const active = style.id === selectedStyle.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            onSelectStyle(style);
                            triggerScan();
                          }}
                          className={cn(
                            'rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors',
                            active
                              ? 'border-champagne bg-champagne text-[#08090D] shadow-sm'
                              : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
                          )}
                        >
                          {style.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Face Shape Analysis */}
                <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.15em] text-champagne">
                      Face Shape Analysis
                    </span>
                    <span className="rounded-full bg-champagne/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent-ink">
                      {uploadedPreview ? 'Custom Upload' : activeModel.faceShape}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between text-ink-muted">
                        <span>Jawline &amp; Temple Ratio</span>
                        <span className="text-ink">{activeModel.jawRatio}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                        <motion.div
                          className="h-full w-full origin-left transform-gpu rounded-full bg-gradient-to-r from-[#C9A46A] to-[#E8D4B0] will-change-transform"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: activeModel.jawRatio / 100 }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-ink-muted">
                        <span>Facial Symmetry Index</span>
                        <span className="text-ink">{activeModel.symmetry}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                        <motion.div
                          className="h-full w-full origin-left transform-gpu rounded-full bg-gradient-to-r from-[#C9A46A] to-[#E8D4B0] will-change-transform"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: activeModel.symmetry / 100 }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. AI Recommendation Preview */}
              <div className="rounded-2xl border border-champagne/30 bg-gradient-to-br from-champagne/10 to-transparent p-4">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-accent-ink">
                      AI Stylist Match: {selectedStyle.name}
                    </p>
                    <p className="leading-relaxed text-ink-muted">
                      {selectedStyle.aiTip}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Interactive Before/After Scanner Stage */}
          <Reveal className="lg:col-span-7" delay={0.08}>
            <div className="relative flex h-full min-h-[440px] flex-col justify-between overflow-hidden rounded-3xl border border-line-strong bg-elevated p-4 shadow-lg sm:min-h-[540px] sm:p-5">
              {/* Top HUD Bar */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2 text-xs text-accent-ink">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      isScanning ? 'bg-emerald-500 animate-ping' : 'bg-champagne',
                    )}
                  />
                  <span>
                    {isScanning
                      ? 'Scanning facial landmarks...'
                      : `Previewing: ${selectedStyle.name}`}
                  </span>
                </div>
                <span className="rounded-full border border-line bg-surface px-3 py-1 text-[11px] text-ink-muted">
                  Drag handle to compare Before / After
                </span>
              </div>

              {/* Before / After Comparison Container */}
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-line bg-[#11131A]">
                <img
                  src={afterSrc}
                  alt={`After look: ${selectedStyle.name}`}
                  className={cn(
                    'h-full w-full object-cover transition-opacity duration-300',
                    uploadedPreview && 'contrast-110 saturate-110 brightness-105',
                  )}
                />

                <div
                  className="absolute inset-0 overflow-hidden will-change-[clip-path]"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={beforeSrc}
                    alt="Original portrait"
                    className="h-full w-full object-cover grayscale-[25%]"
                  />
                </div>

                {isScanning && (
                  <div
                    aria-hidden="true"
                    className="animate-scanline transform-gpu pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-transparent via-[#E8D4B0] to-transparent shadow-[0_0_16px_#C9A46A]"
                  />
                )}

                {/* Corner Targeting Brackets */}
                <div className="pointer-events-none absolute left-4 top-4 z-10 h-6 w-6 border-l-2 border-t-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute right-4 top-4 z-10 h-6 w-6 border-r-2 border-t-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute bottom-4 left-4 z-10 h-6 w-6 border-b-2 border-l-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute bottom-4 right-4 z-10 h-6 w-6 border-b-2 border-r-2 border-[#C9A46A]/65" />

                {/* Divider Line & Knob */}
                <div
                  className="pointer-events-none absolute inset-0 z-20 will-change-transform"
                  style={{ transform: `translate3d(${sliderPos}%, 0, 0)` }}
                >
                  <div className="absolute inset-y-0 left-0 w-0.5 bg-[#E8D4B0] shadow-[0_0_12px_rgba(201,164,106,0.85)]">
                    <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#E8D4B0] bg-[#08090D]/90 text-[#E8D4B0] shadow-xl">
                      <MoveHorizontal className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                <input
                  type="range"
                  min={5}
                  max={95}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  aria-label="Before and after hairstyle comparison slider"
                  className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
                />

                {/* Bottom Labels */}
                <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em]">
                  <span className="rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 text-[#F8F7F4]">
                    Before
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A46A]/45 bg-[#08090D]/85 px-3 py-1 text-[#E8D4B0]">
                    <CheckCircle2 className="h-3 w-3 text-[#C9A46A]" />
                    After · {selectedStyle.name}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
