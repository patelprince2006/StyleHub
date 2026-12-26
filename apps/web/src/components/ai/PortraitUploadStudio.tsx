'use client';

import {
  AlertTriangle,
  Crop,
  ImagePlus,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MIN_DIMENSION = 200;
const MAX_DIMENSION = 4096;

export interface PortraitUploadResult {
  file: File;
  previewDataUrl: string;
  width: number;
  height: number;
}

interface PortraitUploadStudioProps {
  consentGranted: boolean;
  onConsentChange: (val: boolean) => void;
  onPortraitReady: (portrait: PortraitUploadResult | null) => void;
  initialPreviewUrl?: string | null;
}

type AspectPreset = 'original' | '3:4' | '1:1';

export function PortraitUploadStudio({
  consentGranted,
  onConsentChange,
  onPortraitReady,
}: PortraitUploadStudioProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rawImage, setRawImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [aspect, setAspect] = useState<AspectPreset>('3:4');
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);

  const renderProcessedPortrait = useCallback(
    (img: HTMLImageElement, rot: number, z: number, asp: AspectPreset, origName: string) => {
      const swap = rot % 180 !== 0;
      const srcW = swap ? img.naturalHeight : img.naturalWidth;
      const srcH = swap ? img.naturalWidth : img.naturalHeight;

      let outW = srcW;
      let outH = srcH;
      if (asp === '1:1') {
        const side = Math.min(srcW, srcH);
        outW = side;
        outH = side;
      } else if (asp === '3:4') {
        if (srcW / srcH > 0.75) {
          outH = srcH;
          outW = Math.round(srcH * 0.75);
        } else {
          outW = srcW;
          outH = Math.round(srcW / 0.75);
        }
      }

      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(outW, outH));
      const canvasW = Math.max(MIN_DIMENSION, Math.round(outW * scale));
      const canvasH = Math.max(MIN_DIMENSION, Math.round(outH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#111111';
      ctx.fillRect(0, 0, canvasW, canvasH);

      ctx.save();
      ctx.translate(canvasW / 2, canvasH / 2);
      ctx.rotate((rot * Math.PI) / 180);
      const drawScale =
        Math.max(canvasW / srcW, canvasH / srcH) * z;
      ctx.drawImage(
        img,
        -(img.naturalWidth * drawScale) / 2,
        -(img.naturalHeight * drawScale) / 2,
        img.naturalWidth * drawScale,
        img.naturalHeight * drawScale,
      );
      ctx.restore();

      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setRenderedUrl(dataUrl);

      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const baseName = origName.replace(/\.[^.]+$/, '') || 'portrait';
          const outFile = new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
          onPortraitReady({
            file: outFile,
            previewDataUrl: dataUrl,
            width: canvasW,
            height: canvasH,
          });
        },
        'image/jpeg',
        0.9,
      );
    },
    [onPortraitReady],
  );

  useEffect(() => {
    if (rawImage) {
      renderProcessedPortrait(rawImage, rotationDeg, zoom, aspect, fileName);
    }
  }, [rawImage, rotationDeg, zoom, aspect, fileName, renderProcessedPortrait]);

  const handleFile = (file: File) => {
    setErrorMsg(null);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMsg('Unsupported file format. Please upload JPG, JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg('Image exceeds 8MB limit. Please choose a smaller portrait photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth < MIN_DIMENSION || img.naturalHeight < MIN_DIMENSION) {
          setErrorMsg(
            `Image dimensions (${img.naturalWidth}x${img.naturalHeight}px) are too small. Minimum required is ${MIN_DIMENSION}x${MIN_DIMENSION}px.`,
          );
          return;
        }
        if (img.naturalWidth > MAX_DIMENSION || img.naturalHeight > MAX_DIMENSION) {
          setErrorMsg(
            `Image dimensions (${img.naturalWidth}x${img.naturalHeight}px) exceed ${MAX_DIMENSION}px limit.`,
          );
          return;
        }
        setFileName(file.name);
        setRotationDeg(0);
        setZoom(1);
        setRawImage(img);
      };
      img.onerror = () => {
        setErrorMsg('Could not read the selected image file.');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setRawImage(null);
    setRenderedUrl(null);
    setFileName('');
    setRotationDeg(0);
    setZoom(1);
    setErrorMsg(null);
    if (inputRef.current) inputRef.current.value = '';
    onPortraitReady(null);
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {!renderedUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-colors',
            dragOver
              ? 'border-champagne bg-champagne/10'
              : 'border-line bg-elevated hover:border-champagne/60',
          )}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/35 bg-surface text-champagne">
            <ImagePlus className="h-6 w-6" />
          </div>
          <p className="font-heading text-base font-semibold text-ink">
            Drag &amp; Drop Portrait Photo or Browse
          </p>
          <p className="mt-1 max-w-sm text-xs text-ink-muted">
            Supports JPG, PNG, and WebP (200x200px min, up to 8MB). Front-facing natural lighting gives best accuracy.
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-4">
            Choose Photo
          </Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-3xl border border-line bg-elevated p-4">
          <div className="relative mx-auto aspect-[3/4] max-h-80 overflow-hidden rounded-2xl border border-line bg-canvas">
            <img
              src={renderedUrl}
              alt="Prepared portrait preview"
              className="h-full w-full object-contain"
            />
          </div>

          {/* Crop & Rotation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRotationDeg((r) => (r - 90 + 360) % 360)}
                title="Rotate Left 90°"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Rotate Left
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                title="Rotate Right 90°"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate Right
              </Button>
              {(['3:4', '1:1', 'original'] as AspectPreset[]).map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant={aspect === preset ? 'default' : 'ghost'}
                  onClick={() => setAspect(preset)}
                >
                  <Crop className="h-3 w-3" />
                  {preset}
                </Button>
              ))}
            </div>

            <Button type="button" size="sm" variant="outline" onClick={clearPhoto}>
              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
              Remove
            </Button>
          </div>

          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="shrink-0 font-medium">Crop Zoom ({zoom.toFixed(1)}x)</span>
            <input
              type="range"
              min={1}
              max={1.8}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-champagne"
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Privacy & AI Consent */}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-xs">
        <input
          type="checkbox"
          checked={consentGranted}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-champagne"
        />
        <span className="leading-relaxed text-ink-muted">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <ShieldCheck className="h-3.5 w-3.5 text-champagne" />
            Privacy &amp; AI Processing Consent:
          </span>{' '}
          I consent to StyleHub uploading my portrait to its AI processing service (and, where enabled, optional third-party AI providers) to estimate cosmetic face proportions and generate hairstyle previews. My image is never used to train our models, is not permanently saved unless I click Save, and can be deleted anytime from My AI Styles. See our{' '}
          <a href="/privacy#ai-photos" className="font-medium text-accent-ink underline">
            Privacy Policy
          </a>
          .
        </span>
      </label>
    </div>
  );
}
