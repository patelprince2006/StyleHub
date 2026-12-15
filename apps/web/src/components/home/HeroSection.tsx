'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  Armchair,
  Compass,
  RotateCcw,
  Scissors,
  Sparkles,
  SunMoon,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { MagneticButton } from '@/components/animations/MagneticButton';
import type { CameraPreset } from '@/components/home/SalonScene';
import { HeroStaticFallback } from '@/components/home/SalonScene';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const DynamicSalonScene = dynamic(() => import('@/components/home/SalonScene'), {
  ssr: false,
  loading: () => <HeroStaticFallback />,
});

export function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [reclined, setReclined] = useState(false);
  const [mood, setMood] = useState<'atelier' | 'noir'>('atelier');
  const [preset, setPreset] = useState<CameraPreset>('studio');

  useEffect(() => {
    const onScroll = () => {
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      const total = Math.max(rect.height, 1);
      const passed = Math.min(Math.max(-rect.top / total, 0), 1);
      setScrollProgress(passed);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#08090D] pt-20"
    >
      {/* Full-viewport 3D Salon Canvas */}
      <div className="absolute inset-0 z-0">
        <DynamicSalonScene
          scrollProgress={scrollProgress}
          reclined={reclined}
          onToggleRecline={() => setReclined((prev) => !prev)}
          mood={mood}
          preset={preset}
        />
      </div>

      {/* Subtle architectural vignette overlays for crisp text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#08090D] via-[#08090D]/75 to-[#08090D]/25 lg:bg-gradient-to-r lg:from-[#08090D]/92 lg:via-[#08090D]/55 lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-[#08090D] via-[#08090D]/70 to-transparent"
      />

      {/* Foreground Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-4 pb-10 pt-8 sm:px-6 lg:justify-center lg:px-8 lg:py-16">
        <div className="max-w-2xl space-y-7">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2.5 rounded-full border border-[#C9A46A]/35 bg-[#11131A]/75 px-4 py-1.5 backdrop-blur-md"
          >
            <span className="h-2 w-2 rounded-full bg-[#C9A46A] shadow-[0_0_10px_#C9A46A]" />
            <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E8D4B0]">
              Interactive 3D Atelier · AI Grooming Architecture
            </span>
          </motion.div>

          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="font-heading text-5xl font-semibold uppercase leading-[0.96] tracking-tight text-[#F8F7F4] sm:text-6xl lg:text-7xl xl:text-[5.25rem]"
          >
            YOUR STYLE.
            <br />
            <span className="font-serif font-medium italic normal-case gold-gradient-text">
              YOUR IDENTITY.
            </span>
          </motion.h1>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-lg text-base leading-relaxed text-[#A5A5AC] sm:text-lg"
          >
            Discover your perfect look. Find expert stylists. Experience the future of grooming.
          </motion.p>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-4 pt-1"
          >
            <MagneticButton>
              <Button
                size="lg"
                onClick={() => scrollToSection('discover-salons')}
                className="group rounded-full px-7"
              >
                <Compass className="h-4 w-4" />
                Explore Salons
                <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </Button>
            </MagneticButton>

            <MagneticButton>
              <Button
                size="lg"
                variant="outline"
                onClick={() => scrollToSection('explore-style')}
                className="rounded-full border-[#C9A46A]/35 bg-[#11131A]/70 px-7 backdrop-blur-md hover:bg-[#171A23]"
              >
                <Sparkles className="h-4 w-4 text-[#C9A46A]" />
                Discover Your Style
              </Button>
            </MagneticButton>
          </motion.div>
        </div>
      </div>

      {/* Bottom Interactive 3D Studio Controls Bar */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.32 }}
        className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 pb-6 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#11131A]/80 p-1.5 backdrop-blur-xl">
          <span className="hidden px-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#A5A5AC] sm:inline">
            3D Camera
          </span>
          {(
            [
              { id: 'studio', label: 'Full Atelier', icon: <RotateCcw className="h-3.5 w-3.5" /> },
              { id: 'chair', label: 'Chair Focus', icon: <Armchair className="h-3.5 w-3.5" /> },
              { id: 'tools', label: 'Tools Orbit', icon: <Scissors className="h-3.5 w-3.5" /> },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => setPreset(cam.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
                preset === cam.id
                  ? 'bg-[#C9A46A] text-[#08090D] shadow-sm'
                  : 'text-[#A5A5AC] hover:bg-white/[0.06] hover:text-[#F8F7F4]',
              )}
            >
              {cam.icon}
              {cam.label}
            </button>
          ))}

          <div className="mx-1 h-4 w-px bg-white/10" />

          <button
            type="button"
            onClick={() => setReclined((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
              reclined
                ? 'bg-[#E8D4B0]/20 text-[#E8D4B0] ring-1 ring-[#C9A46A]/45'
                : 'text-[#A5A5AC] hover:bg-white/[0.06] hover:text-[#F8F7F4]',
            )}
          >
            <Armchair className="h-3.5 w-3.5 text-[#C9A46A]" />
            {reclined ? 'Upright Chair' : 'Recline Chair'}
          </button>

          <button
            type="button"
            onClick={() => setMood((m) => (m === 'atelier' ? 'noir' : 'atelier'))}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#A5A5AC] transition-all hover:bg-white/[0.06] hover:text-[#F8F7F4]"
            aria-label="Toggle studio lighting mood"
          >
            <SunMoon className="h-3.5 w-3.5 text-[#C9A46A]" />
            {mood === 'atelier' ? 'Atelier Gold' : 'Noir Spot'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => scrollToSection('explore-style')}
          className="hidden items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A5A5AC] transition-colors hover:text-[#E8D4B0] md:flex"
        >
          <span>Scroll to Explore</span>
          <span className="inline-block h-5 w-3 rounded-full border border-[#C9A46A]/50 p-0.5">
            <span className="block h-1.5 w-1.5 rounded-full bg-[#C9A46A] animate-bounce" />
          </span>
        </button>
      </motion.div>
    </section>
  );
}
