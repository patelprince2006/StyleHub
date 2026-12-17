'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Component,
  MutableRefObject,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { BarberChair } from '@/components/3d/BarberChair';
import { SalonEnvironment } from '@/components/3d/SalonEnvironment';
import { SceneLighting } from '@/components/3d/SceneLighting';
import type { Theme } from '@/providers/theme-provider';

export type CameraPreset = 'studio' | 'chair';

interface SalonSceneProps {
  scrollProgressRef: MutableRefObject<number>;
  reclined: boolean;
  onToggleRecline: () => void;
  preset: CameraPreset;
  theme: Theme;
  isInView: boolean;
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
  scrollProgressRef,
  pointerRef,
  preset,
  isMobile,
}: {
  scrollProgressRef: MutableRefObject<number>;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  preset: CameraPreset;
  isMobile: boolean;
}) {
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3()).current;
  const lookVec = useRef(new THREE.Vector3()).current;

  useFrame((_, delta) => {
    const desktopOffset = isMobile ? 0 : -0.9;
    const basePos: [number, number, number] =
      preset === 'chair' ? [1.45, 1.55, 3.3] : [0.55, 2.0, 4.75];
    const baseLook: [number, number, number] =
      preset === 'chair'
        ? [desktopOffset * 0.65, 1.1, 0.1]
        : [desktopOffset, 1.22, -0.3];

    const scroll = scrollProgressRef.current;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    targetVec.set(
      basePos[0] + px * (isMobile ? 0.08 : 0.25) + scroll * 0.45,
      basePos[1] + py * (isMobile ? 0.05 : 0.14) + scroll * 0.3,
      basePos[2] - scroll * 0.9,
    );
    lookVec.set(baseLook[0] + px * 0.06, baseLook[1] + py * 0.04, baseLook[2]);

    camera.position.lerp(targetVec, Math.min(1, delta * 3.5));
    camera.lookAt(lookVec);
  });

  return null;
}

export function HeroStaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-canvas">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_42%,rgba(201,164,106,0.16),transparent_52%)]" />
      <div className="relative flex flex-col items-center lg:translate-x-44">
        <div className="relative h-72 w-52 rounded-[999px] border border-champagne/45 bg-gradient-to-b from-elevated via-surface to-canvas shadow-[0_18px_50px_rgba(0,0,0,0.12)] sm:h-88 sm:w-60">
          <div className="absolute inset-2 rounded-[999px] border border-champagne/30" />
          <div className="absolute inset-x-8 bottom-8 flex flex-col items-center gap-3">
            <div className="h-20 w-24 rounded-t-3xl border border-champagne/40 bg-elevated" />
            <div className="h-5 w-28 rounded-xl border border-champagne/45 bg-surface" />
            <div className="h-10 w-2.5 bg-gradient-to-b from-champagne-light to-champagne-dark" />
            <div className="h-2.5 w-24 rounded-full bg-gradient-to-r from-champagne-dark via-champagne-light to-champagne-dark" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SalonScene({
  scrollProgressRef,
  reclined,
  onToggleRecline,
  preset,
  theme,
  isInView,
}: SalonSceneProps) {
  const [webglReady, setWebglReady] = useState(true);
  const [canvasMounted, setCanvasMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 768);
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) =>
      setReducedMotion(e.matches);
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
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Defer Canvas hydration until browser is idle so initial paint has zero lag
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(() => setCanvasMounted(true), {
        timeout: 200,
      });
    } else {
      timeoutId = setTimeout(() => setCanvasMounted(true), 80);
    }

    return () => {
      window.removeEventListener('resize', checkViewport);
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
      if (idleId !== undefined && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, []);

  if (!webglReady || reducedMotion || !canvasMounted) {
    return <HeroStaticFallback />;
  }

  return (
    <CanvasErrorBoundary fallback={<HeroStaticFallback />}>
      <Canvas
        shadows={false}
        frameloop={isInView ? 'always' : 'demand'}
        dpr={[1, 1.25]}
        camera={{
          position: [0.55, 2.0, 4.75],
          fov: isMobile ? 48 : 38,
          near: 0.1,
          far: 30,
        }}
        gl={{
          antialias: !isMobile,
          powerPreference: 'default',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: theme === 'light' ? 1.0 : 1.08,
        }}
        className="h-full w-full"
      >
        <CameraRig
          scrollProgressRef={scrollProgressRef}
          pointerRef={pointerRef}
          preset={preset}
          isMobile={isMobile}
        />
        <SceneLighting theme={theme} />
        <SalonEnvironment theme={theme} />
        <BarberChair
          scrollProgressRef={scrollProgressRef}
          reclined={reclined}
          theme={theme}
          onToggleRecline={onToggleRecline}
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
