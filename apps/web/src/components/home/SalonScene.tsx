'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, ReactNode, useEffect, useState } from 'react';
import * as THREE from 'three';
import { BarberChair } from '@/components/3d/BarberChair';
import { FloatingTools } from '@/components/3d/FloatingTools';
import { SalonEnvironment } from '@/components/3d/SalonEnvironment';
import { SceneLighting } from '@/components/3d/SceneLighting';

export type CameraPreset = 'studio' | 'chair' | 'tools';

interface SalonSceneProps {
  scrollProgress: number;
  reclined: boolean;
  onToggleRecline: () => void;
  mood: 'atelier' | 'noir';
  preset: CameraPreset;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function CameraRig({
  scrollProgress,
  pointer,
  preset,
  isMobile,
}: {
  scrollProgress: number;
  pointer: { x: number; y: number };
  preset: CameraPreset;
  isMobile: boolean;
}) {
  const { camera } = useThree();
  const targetVec = useState(() => new THREE.Vector3())[0];
  const lookVec = useState(() => new THREE.Vector3())[0];

  useFrame((_, delta) => {
    const desktopOffset = isMobile ? 0 : -0.95;

    let basePos: [number, number, number] = [0.6, 2.05, 4.7];
    let baseLook: [number, number, number] = [desktopOffset, 1.25, -0.3];

    if (preset === 'chair') {
      basePos = [1.55, 1.55, 3.25];
      baseLook = [desktopOffset * 0.65, 1.1, 0.1];
    } else if (preset === 'tools') {
      basePos = [-1.4, 2.35, 3.8];
      baseLook = [desktopOffset * 0.7, 1.5, 0.2];
    }

    // Scroll-driven cinematic push-in & elevation glide
    const scrollZ = scrollProgress * -1.15;
    const scrollY = scrollProgress * 0.42;
    const scrollX = scrollProgress * 0.55;

    // Gentle mouse-follow parallax
    const parallaxX = pointer.x * (isMobile ? 0.12 : 0.42);
    const parallaxY = pointer.y * (isMobile ? 0.08 : 0.22);

    targetVec.set(
      basePos[0] + parallaxX + scrollX,
      basePos[1] + parallaxY + scrollY,
      basePos[2] + scrollZ,
    );
    lookVec.set(
      baseLook[0] + pointer.x * 0.1,
      baseLook[1] + pointer.y * 0.06,
      baseLook[2],
    );

    camera.position.lerp(targetVec, Math.min(1, delta * 3.8));
    camera.lookAt(lookVec);
  });

  return null;
}

export function HeroStaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#08090D]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_42%,rgba(201,164,106,0.22),transparent_52%),radial-gradient(circle_at_30%_75%,rgba(124,148,196,0.12),transparent_50%)]" />
      {/* Sculptural architectural mirror + chair silhouette fallback */}
      <div className="relative flex flex-col items-center lg:translate-x-44">
        <div className="relative h-80 w-56 rounded-[999px] border-2 border-[#C9A46A]/60 bg-gradient-to-b from-[#171A23] via-[#0C0E14] to-[#08090D] shadow-[0_0_80px_rgba(201,164,106,0.22)] sm:h-96 sm:w-64">
          <div className="absolute inset-2 rounded-[999px] border border-[#E8D4B0]/50 shadow-[inset_0_0_30px_rgba(232,212,176,0.2)]" />
          <div className="absolute inset-x-8 bottom-8 flex flex-col items-center gap-3">
            <div className="h-24 w-28 rounded-t-3xl border border-[#C9A46A]/45 bg-[#171A23]" />
            <div className="h-6 w-32 rounded-xl border border-[#C9A46A]/55 bg-[#11131A]" />
            <div className="h-12 w-3 bg-gradient-to-b from-[#E8D4B0] to-[#9E7940]" />
            <div className="h-3 w-28 rounded-full bg-gradient-to-r from-[#8E6B36] via-[#E8D4B0] to-[#8E6B36]" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SalonScene({
  scrollProgress,
  reclined,
  onToggleRecline,
  mood,
  preset,
}: SalonSceneProps) {
  const [webglReady, setWebglReady] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener('resize', checkViewport);

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener('change', onMotionChange);

    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('resize', checkViewport);
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  if (!webglReady || reducedMotion) {
    return <HeroStaticFallback />;
  }

  return (
    <CanvasErrorBoundary fallback={<HeroStaticFallback />}>
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.35] : [1, 2]}
        camera={{ position: [0.6, 2.05, 4.7], fov: isMobile ? 48 : 38, near: 0.1, far: 45 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        className="h-full w-full"
      >
        <CameraRig
          scrollProgress={scrollProgress}
          pointer={pointer}
          preset={preset}
          isMobile={isMobile}
        />
        <SceneLighting mood={mood} isMobile={isMobile} />
        <SalonEnvironment isMobile={isMobile} reducedMotion={reducedMotion} />
        <BarberChair
          scrollProgress={scrollProgress}
          reclined={reclined}
          onToggleRecline={onToggleRecline}
        />
        <FloatingTools reducedMotion={reducedMotion} pointer={pointer} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
