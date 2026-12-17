'use client';

import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Reveal } from '@/components/animations/Reveal';
import { TiltCard } from '@/components/animations/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HAIRSTYLES, HairstyleItem } from '@/data/showcase-data';
import { cn } from '@/lib/utils';

interface StyleExplorerProps {
  selectedStyleId: string;
  onSelectStyle: (style: HairstyleItem) => void;
}

export function StyleExplorer({
  selectedStyleId,
  onSelectStyle,
}: StyleExplorerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const scrollTrack = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const distance = direction === 'left' ? -380 : 380;
    trackRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  const handleTryInStudio = (style: HairstyleItem) => {
    onSelectStyle(style);
  };

  return (
    <section
      id="explore-style"
      className="relative overflow-hidden border-t border-line bg-canvas py-20 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,0.12),transparent_70%)]"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-champagne">
                <Scissors className="h-3.5 w-3.5" />
                <span>Curated Lookbook · 01</span>
              </div>
              <h2 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
                Trending{' '}
                <span className="font-serif italic font-medium text-accent-ink">
                  Hairstyles
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Browse six precision-crafted grooming silhouettes. Select any cut to discover verified salons offering that style.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => scrollTrack('left')}
                aria-label="Scroll styles left"
                className="rounded-full"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => scrollTrack('right')}
                aria-label="Scroll styles right"
                className="rounded-full"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Horizontal Discovery Carousel */}
      <div
        ref={trackRef}
        className="no-scrollbar mx-auto flex max-w-[1440px] snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-6 sm:px-8 lg:px-12"
      >
        {HAIRSTYLES.map((style, index) => {
          const isSelected = selectedStyleId === style.id;
          const isHovered = hoveredId === style.id;

          return (
            <div
              key={style.id}
              className="w-[82vw] shrink-0 snap-start sm:w-[340px] lg:w-[370px]"
            >
              <TiltCard className="h-full rounded-3xl">
                <article
                  onMouseEnter={() => setHoveredId(style.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={cn(
                    'group relative flex h-[480px] flex-col justify-between overflow-hidden rounded-3xl border bg-[#171A23] transition-colors duration-200',
                    isSelected
                      ? 'border-champagne shadow-[0_12px_32px_rgba(201,164,106,0.22)]'
                      : 'border-line hover:border-champagne/60',
                  )}
                >
                  <img
                    src={style.image}
                    alt={style.name}
                    loading="lazy"
                    className={cn(
                      'absolute inset-0 h-full w-full object-cover transition-transform duration-500',
                      isHovered ? 'scale-105' : 'scale-100',
                    )}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/45 to-[#08090D]/20" />

                  {/* Top Badges */}
                  <div className="relative z-10 flex items-center justify-between p-5">
                    <span className="rounded-full border border-white/20 bg-[#08090D]/80 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#E8D4B0]">
                      0{index + 1} · {style.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#08090D]/80 px-2.5 py-1 text-[11px] text-[#D4D4D8]">
                      <Clock className="h-3 w-3 text-[#C9A46A]" />
                      {style.duration}
                    </span>
                  </div>

                  {/* Bottom Details */}
                  <div className="relative z-10 space-y-3.5 p-6">
                    <div className="flex flex-wrap gap-1.5">
                      {style.faceShapes.map((shape) => (
                        <Badge
                          key={shape}
                          variant="outline"
                          className="border-white/20 bg-[#08090D]/80 text-[10px] text-[#F8F7F4]"
                        >
                          {shape}
                        </Badge>
                      ))}
                      <Badge className="border-[#C9A46A]/45 bg-[#C9A46A]/20 text-[10px] text-[#E8D4B0]">
                        {style.maintenance} Upkeep
                      </Badge>
                    </div>

                    <div>
                      <h3 className="font-heading text-2xl font-semibold text-[#F8F7F4]">
                        {style.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#D4D4D8]">
                        {style.description}
                      </p>
                    </div>

                    <div className="pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? 'default' : 'outline'}
                        onClick={() => handleTryInStudio(style)}
                        className={cn(
                          'w-full rounded-xl',
                          !isSelected &&
                            'border-white/25 bg-[#08090D]/80 text-[#F8F7F4] hover:border-[#C9A46A] hover:bg-[#08090D]',
                        )}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Find Salons for Cut
                      </Button>
                    </div>
                  </div>
                </article>
              </TiltCard>
            </div>
          );
        })}
      </div>
    </section>
  );
}
