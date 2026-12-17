'use client';

import type { Theme } from '@/providers/theme-provider';

interface SceneLightingProps {
  theme: Theme;
}

export function SceneLighting({ theme }: SceneLightingProps) {
  const isLight = theme === 'light';
  const bg = isLight ? '#FAF8F4' : '#08090D';

  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 7, 16]} />

      {/* Lightweight ambient + key + rim lighting (no shadow maps or cubemap baking) */}
      <ambientLight
        intensity={isLight ? 1.15 : 0.65}
        color={isLight ? '#FFF8EC' : '#E8D4B0'}
      />
      <directionalLight
        position={[3.5, 5.5, 4]}
        intensity={isLight ? 1.65 : 2.1}
        color={isLight ? '#FFF4E0' : '#F3D8A8'}
      />
      <directionalLight
        position={[-4, 3, -3]}
        intensity={isLight ? 0.65 : 0.95}
        color={isLight ? '#DCE4F5' : '#8CA6D9'}
      />
    </>
  );
}
