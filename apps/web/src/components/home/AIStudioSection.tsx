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
      className="relative overflow-hidden border-t border-white/10 bg-[#11131A] py-24 sm:py-32"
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
          <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <Badge variant="bronze" className="px-3.5 py-1">
                <ScanFace className="h-3.5 w-3.5" />
                AI Hairstyle Studio · Interactive UI Preview
              </Badge>
              <h2 className="font-heading text-3xl font-semibold uppercase tracking-tight text-[#F8F7F4] sm:text-5xl">
                YOUR NEXT LOOK{' '}
                <span className="font-serif italic font-medium normal-case text-[#E8D4B0]">
                  STARTS HERE.
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-[#A5A5AC] sm:text-base">
                Test local portrait uploads, inspect facial proportion telemetry, and slide between original and styled previews.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C9A46A]/30 bg-[#171A23]/90 px-4 py-3 text-xs text-[#E8D4B0]">
              <p className="font-semibold">Implemented vs. Roadmap Transparency</p>
              <p className="mt-0.5 text-[#A5A5AC]">
                Photo upload &amp; slider comparison run live in-browser. Neural face-mesh &amp; generative AI rendering launch in Phase 4.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Console */}
          <Reveal className="lg:col-span-5" delay={0.05}>
            <div className="flex h-full flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#171A23]/90 p-6 backdrop-blur-xl sm:p-7">
              <div className="space-y-6">
                {/* 1. Upload / Sample Photo Picker */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D4B0]">
                      01 · Portrait Input
                    </span>
                    {uploadedFileName && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedPreview(null);
                          setUploadedFileName(null);
                        }}
                        className="text-xs text-[#C9A46A] hover:underline"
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
                      className="flex-1 border-dashed border-[#C9A46A]/45 bg-[#11131A] hover:border-[#C9A46A]"
                    >
                      <Upload className="h-4 w-4 text-[#C9A46A]" />
                      {uploadedFileName ? 'Replace Photo' : 'Upload Your Photo'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={triggerScan}
                      className="shrink-0"
                    >
                      <Camera className="h-4 w-4 text-[#C9A46A]" />
                      Run Scan Preview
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
                          'flex items-center gap-2 rounded-xl border p-1.5 text-left transition-all',
                          !uploadedPreview && activeModelIndex === idx
                            ? 'border-[#C9A46A] bg-[#C9A46A]/10'
                            : 'border-white/10 bg-[#11131A] hover:border-white/25',
                        )}
                      >
                        <img
                          src={model.beforeImage}
                          alt={model.label}
                          className="h-8 w-8 shrink-0 rounded-lg object-cover"
                        />
                        <span className="text-[11px] font-medium text-[#F8F7F4]">
                          {model.label.replace('Studio Profile ', 'Model ')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Hairstyle Selection */}
                <div className="space-y-3 border-t border-white/10 pt-5">
                  <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D4B0]">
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
                            'rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all',
                            active
                              ? 'border-[#C9A46A] bg-[#C9A46A] text-[#08090D] shadow-sm'
                              : 'border-white/10 bg-[#11131A] text-[#A5A5AC] hover:border-white/25 hover:text-[#F8F7F4]',
                          )}
                        >
                          {style.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Face Shape Analysis Preview */}
                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#11131A] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#C9A46A]">
                      Face Shape Analysis (Preview)
                    </span>
                    <span className="rounded-full bg-[#C9A46A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#E8D4B0]">
                      {uploadedPreview ? 'Custom Upload' : activeModel.faceShape}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1 text-xs">
                    <div>
                      <div className="mb-1 flex justify-between text-[#A5A5AC]">
                        <span>Jawline &amp; Temple Ratio</span>
                        <span className="text-[#F8F7F4]">{activeModel.jawRatio}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-[#C9A46A] to-[#E8D4B0]"
                          initial={{ width: 0 }}
                          animate={{ width: `${activeModel.jawRatio}%` }}
                          transition={{ duration: 0.6 }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[#A5A5AC]">
                        <span>Facial Symmetry Index</span>
                        <span className="text-[#F8F7F4]">{activeModel.symmetry}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-[#C9A46A] to-[#E8D4B0]"
                          initial={{ width: 0 }}
                          animate={{ width: `${activeModel.symmetry}%` }}
                          transition={{ duration: 0.6 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. AI Recommendation Preview */}
              <div className="rounded-2xl border border-[#C9A46A]/30 bg-gradient-to-br from-[#C9A46A]/10 to-transparent p-4">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A46A]" />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-[#E8D4B0]">
                      AI Stylist Match: {selectedStyle.name}
                    </p>
                    <p className="leading-relaxed text-[#A5A5AC]">
                      {selectedStyle.aiTip}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Interactive Before/After Scanner Stage */}
          <Reveal className="lg:col-span-7" delay={0.12}>
            <div className="relative flex h-full min-h-[460px] flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-[#08090D] p-4 shadow-2xl sm:min-h-[560px] sm:p-5">
              {/* Top HUD Bar */}
              <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2 text-xs text-[#E8D4B0]">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      isScanning ? 'bg-emerald-400 animate-ping' : 'bg-[#C9A46A]',
                    )}
                  />
                  <span>
                    {isScanning
                      ? 'Scanning facial landmarks...'
                      : `Previewing: ${selectedStyle.name}`}
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-[#171A23] px-3 py-1 text-[11px] text-[#A5A5AC]">
                  Drag handle to compare Before / After
                </span>
              </div>

              {/* Before / After Comparison Container */}
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#11131A]">
                {/* AFTER image (full base layer) */}
                <img
                  src={afterSrc}
                  alt={`After preview: ${selectedStyle.name}`}
                  className={cn(
                    'h-full w-full object-cover transition-all duration-500',
                    uploadedPreview && 'contrast-110 saturate-110 brightness-105',
                  )}
                />

                {/* BEFORE image (clipped via inset so aspect ratio never distorts) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={beforeSrc}
                    alt="Original portrait"
                    className="h-full w-full object-cover grayscale-[25%]"
                  />
                </div>

                {/* Animated Scanning Line */}
                <div
                  aria-hidden="true"
                  className={cn(
                    'animate-scanline pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-gradient-to-r from-transparent via-[#E8D4B0] to-transparent shadow-[0_0_20px_#C9A46A]',
                    isScanning && 'h-1',
                  )}
                />

                {/* Corner Targeting Brackets */}
                <div className="pointer-events-none absolute left-4 top-4 z-10 h-6 w-6 border-l-2 border-t-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute right-4 top-4 z-10 h-6 w-6 border-r-2 border-t-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute bottom-4 left-4 z-10 h-6 w-6 border-b-2 border-l-2 border-[#C9A46A]/65" />
                <div className="pointer-events-none absolute bottom-4 right-4 z-10 h-6 w-6 border-b-2 border-r-2 border-[#C9A46A]/65" />

                {/* Divider Line & Knob */}
                <div
                  className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#E8D4B0] shadow-[0_0_16px_rgba(201,164,106,0.9)]"
                  style={{ left: `${sliderPos}%` }}
                >
                  <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#E8D4B0] bg-[#08090D]/90 text-[#E8D4B0] shadow-xl">
                    <MoveHorizontal className="h-4 w-4" />
                  </div>
                </div>

                {/* Transparent interactive range overlay */}
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  aria-label="Before and after hairstyle preview slider"
                  className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
                />

                {/* Bottom Labels */}
                <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em]">
                  <span className="rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 text-[#F8F7F4] backdrop-blur-md">
                    Before
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A46A]/45 bg-[#08090D]/85 px-3 py-1 text-[#E8D4B0] backdrop-blur-md">
                    <CheckCircle2 className="h-3 w-3 text-[#C9A46A]" />
                    After · {selectedStyle.name} Preview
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
