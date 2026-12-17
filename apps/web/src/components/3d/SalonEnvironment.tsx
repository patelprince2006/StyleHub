'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import type { Theme } from '@/providers/theme-provider';

interface SalonEnvironmentProps {
  theme: Theme;
}

export function SalonEnvironment({ theme }: SalonEnvironmentProps) {
  const isLight = theme === 'light';

  const materials = useMemo(() => {
    const goldFrame = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#B38846' : '#C9A46A'),
      roughness: 0.32,
      metalness: 0.78,
    });

    const mirrorGlass = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#EDE8DF' : '#12151E'),
      roughness: 0.2,
      metalness: 0.45,
    });

    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#F1ECE2' : '#0B0D13'),
      roughness: 0.75,
      metalness: 0.15,
    });

    return { goldFrame, mirrorGlass, floorMat };
  }, [isLight]);

  return (
    <group>
      {/* Simple low-cost architectural studio floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={materials.floorMat}
      >
        <circleGeometry args={[10, 32]} />
      </mesh>

      {/* Subtle gold floor ring */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.38, 1.41, 48]} />
        <meshBasicMaterial
          color={isLight ? '#B38846' : '#C9A46A'}
          transparent
          opacity={isLight ? 0.35 : 0.28}
        />
      </mesh>

      {/* Minimalist Architectural Salon Mirror Backdrop */}
      <group position={[0, 1.95, -2.1]}>
        <mesh material={materials.goldFrame}>
          <boxGeometry args={[2.2, 2.9, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.035]} material={materials.mirrorGlass}>
          <planeGeometry args={[2.04, 2.74]} />
        </mesh>
      </group>
    </group>
  );
}
