'use client';

import { useFrame } from '@react-three/fiber';
import { MutableRefObject, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Theme } from '@/providers/theme-provider';

interface BarberChairProps {
  scrollProgressRef: MutableRefObject<number>;
  reclined: boolean;
  theme: Theme;
  onToggleRecline?: () => void;
}

export function BarberChair({
  scrollProgressRef,
  reclined,
  theme,
  onToggleRecline,
}: BarberChairProps) {
  const chairGroupRef = useRef<THREE.Group>(null);
  const backrestRef = useRef<THREE.Group>(null);
  const calfRestRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const isLight = theme === 'light';

  const materials = useMemo(() => {
    const leather = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#2C2621' : '#161922'),
      roughness: 0.55,
      metalness: 0.08,
    });

    const champagneGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#B38846' : '#C9A46A'),
      roughness: 0.28,
      metalness: 0.85,
    });

    const darkChrome = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLight ? '#4A4640' : '#2A2E39'),
      roughness: 0.25,
      metalness: 0.85,
    });

    return { leather, champagneGold, darkChrome };
  }, [isLight]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (chairGroupRef.current) {
      const targetRotY = -0.35 + scrollProgressRef.current * 0.65;
      chairGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        chairGroupRef.current.rotation.y,
        targetRotY,
        dt * 4,
      );
    }

    if (backrestRef.current) {
      const targetRecline = reclined ? -0.45 : -0.16;
      backrestRef.current.rotation.x = THREE.MathUtils.lerp(
        backrestRef.current.rotation.x,
        targetRecline,
        dt * 5,
      );
    }

    if (calfRestRef.current) {
      const targetLeg = reclined ? 0.62 : 0.06;
      calfRestRef.current.rotation.x = THREE.MathUtils.lerp(
        calfRestRef.current.rotation.x,
        targetLeg,
        dt * 5,
      );
    }
  });

  return (
    <group
      ref={chairGroupRef}
      position={[0, 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onToggleRecline?.();
      }}
    >
      {/* Hydraulic Base & Column */}
      <mesh position={[0, 0.03, 0]} material={materials.darkChrome}>
        <cylinderGeometry args={[0.68, 0.74, 0.06, 24]} />
      </mesh>
      <mesh position={[0, 0.07, 0]} material={materials.champagneGold}>
        <cylinderGeometry args={[0.6, 0.64, 0.025, 24]} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.76, 0.8, 32]} />
        <meshBasicMaterial
          color="#C9A46A"
          transparent
          opacity={hovered ? 0.6 : 0.22}
        />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={materials.darkChrome}>
        <cylinderGeometry args={[0.13, 0.15, 0.52, 16]} />
      </mesh>

      {/* Seat Frame & Cushion */}
      <mesh position={[0, 0.64, 0.02]} material={materials.champagneGold}>
        <boxGeometry args={[0.84, 0.06, 0.8]} />
      </mesh>
      <mesh position={[0, 0.75, 0.03]} material={materials.leather}>
        <boxGeometry args={[0.82, 0.17, 0.78]} />
      </mesh>

      {/* Reclining Backrest & Headrest */}
      <group ref={backrestRef} position={[0, 0.82, -0.34]}>
        <mesh position={[0, 0.44, 0.02]} material={materials.leather}>
          <boxGeometry args={[0.78, 0.92, 0.15]} />
        </mesh>
        <mesh position={[0, 0.42, -0.07]} material={materials.champagneGold}>
          <boxGeometry args={[0.72, 0.88, 0.04]} />
        </mesh>
        <mesh position={[0, 1.02, 0]} material={materials.champagneGold}>
          <cylinderGeometry args={[0.02, 0.02, 0.24, 10]} />
        </mesh>
        <mesh position={[0, 1.18, 0.02]} material={materials.leather}>
          <boxGeometry args={[0.42, 0.2, 0.14]} />
        </mesh>
      </group>

      {/* Minimalist Armrests */}
      {[-1, 1].map((side) => (
        <group key={`arm-${side}`} position={[side * 0.47, 0.86, 0.03]}>
          <mesh position={[0, -0.1, 0.04]} material={materials.champagneGold}>
            <boxGeometry args={[0.045, 0.26, 0.58]} />
          </mesh>
          <mesh position={[0, 0.05, 0.05]} material={materials.leather}>
            <boxGeometry args={[0.1, 0.055, 0.64]} />
          </mesh>
        </group>
      ))}

      {/* Articulated Calf Rest & Footplate */}
      <group ref={calfRestRef} position={[0, 0.64, 0.42]}>
        <mesh
          position={[0, -0.2, 0.1]}
          rotation={[-0.2, 0, 0]}
          material={materials.leather}
        >
          <boxGeometry args={[0.62, 0.26, 0.07]} />
        </mesh>
        <mesh position={[0, -0.46, 0.22]} material={materials.champagneGold}>
          <boxGeometry args={[0.64, 0.04, 0.26]} />
        </mesh>
      </group>
    </group>
  );
}
