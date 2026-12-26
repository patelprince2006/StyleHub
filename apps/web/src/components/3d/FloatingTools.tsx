'use client';

import { Float } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

interface FloatingToolsProps {
  reducedMotion: boolean;
  pointer: { x: number; y: number };
}

function BarberScissors({
  materials,
}: {
  materials: {
    chrome: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
  };
}) {
  return (
    <group>
      {/* Blade 1 */}
      <group rotation={[0, 0, 0.24]}>
        <mesh position={[0, 0.28, 0]} material={materials.chrome} castShadow>
          <boxGeometry args={[0.055, 0.62, 0.012]} />
        </mesh>
        <mesh position={[0, -0.18, 0]} material={materials.gold} castShadow>
          <boxGeometry args={[0.032, 0.34, 0.014]} />
        </mesh>
        <mesh position={[0.06, -0.37, 0]} material={materials.gold} castShadow>
          <torusGeometry args={[0.072, 0.015, 16, 32]} />
        </mesh>
      </group>

      {/* Blade 2 */}
      <group rotation={[0, 0, -0.24]}>
        <mesh position={[0, 0.28, 0.014]} material={materials.chrome} castShadow>
          <boxGeometry args={[0.055, 0.62, 0.012]} />
        </mesh>
        <mesh position={[0, -0.18, 0.014]} material={materials.gold} castShadow>
          <boxGeometry args={[0.032, 0.34, 0.014]} />
        </mesh>
        <mesh position={[-0.06, -0.37, 0.014]} material={materials.gold} castShadow>
          <torusGeometry args={[0.072, 0.015, 16, 32]} />
        </mesh>
      </group>

      {/* Pivot Screw */}
      <mesh
        position={[0, 0, 0.008]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.gold}
      >
        <cylinderGeometry args={[0.025, 0.025, 0.035, 16]} />
      </mesh>
    </group>
  );
}

export function FloatingTools({ reducedMotion, pointer }: FloatingToolsProps) {
  const scissorsRef = useRef<THREE.Group>(null);
  const razorRef = useRef<THREE.Group>(null);
  const combRef = useRef<THREE.Group>(null);
  const [hoveredTool, setHoveredTool] = useState<string | null>(null);

  const materials = useMemo(() => {
    const chrome = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E5E8F0'),
      roughness: 0.1,
      metalness: 0.98,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C9A46A'),
      roughness: 0.2,
      metalness: 0.92,
    });
    const obsidian = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#13161E'),
      roughness: 0.3,
      metalness: 0.4,
    });
    return { chrome, gold, obsidian };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = clock.getElapsedTime();
    if (scissorsRef.current) {
      const spinSpeed = hoveredTool === 'scissors' ? 1.4 : 0.35;
      scissorsRef.current.rotation.y += dt * spinSpeed;
      scissorsRef.current.position.x = THREE.MathUtils.lerp(
        scissorsRef.current.position.x,
        -1.55 + pointer.x * 0.14,
        dt * 3,
      );
      scissorsRef.current.position.y = THREE.MathUtils.lerp(
        scissorsRef.current.position.y,
        1.78 + pointer.y * 0.1,
        dt * 3,
      );
    }

    if (razorRef.current) {
      razorRef.current.rotation.z = 0.4 + Math.sin(t * 0.8) * 0.12;
      razorRef.current.rotation.y +=
        dt * (hoveredTool === 'razor' ? 1.2 : 0.25);
      razorRef.current.position.x = THREE.MathUtils.lerp(
        razorRef.current.position.x,
        1.52 + pointer.x * 0.12,
        dt * 3,
      );
    }

    if (combRef.current) {
      combRef.current.rotation.y +=
        dt * (hoveredTool === 'comb' ? 1.2 : 0.22);
    }
  });

  return (
    <group>
      {/* 1. Floating Metallic Scissors (Left) */}
      <Float
        speed={reducedMotion ? 0 : 1.8}
        rotationIntensity={reducedMotion ? 0 : 0.35}
        floatIntensity={reducedMotion ? 0 : 0.45}
      >
        <group
          ref={scissorsRef}
          position={[-1.55, 1.78, 0.55]}
          rotation={[0.25, 0.5, -0.32]}
          scale={0.85}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTool('scissors');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredTool(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <BarberScissors materials={materials} />
        </group>
      </Float>

      {/* 2. Floating Luxury Straight Razor (Right High) */}
      <Float
        speed={reducedMotion ? 0 : 1.5}
        rotationIntensity={reducedMotion ? 0 : 0.3}
        floatIntensity={reducedMotion ? 0 : 0.38}
      >
        <group
          ref={razorRef}
          position={[1.52, 2.05, 0.4]}
          rotation={[0.2, -0.4, 0.42]}
          scale={0.9}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTool('razor');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredTool(null);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Gold Scales Handle */}
          <mesh position={[0, -0.18, 0]} material={materials.gold} castShadow>
            <boxGeometry args={[0.075, 0.54, 0.032]} />
          </mesh>
          {/* Mirror Blade */}
          <mesh
            position={[0.16, 0.18, 0]}
            rotation={[0, 0, -0.78]}
            material={materials.chrome}
            castShadow
          >
            <boxGeometry args={[0.09, 0.46, 0.012]} />
          </mesh>
          {/* Hinge Pin */}
          <mesh
            position={[0, 0.07, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.chrome}
          >
            <cylinderGeometry args={[0.024, 0.024, 0.05, 16]} />
          </mesh>
        </group>
      </Float>

      {/* 3. Floating Precision Gold & Obsidian Styling Comb (Right Low) */}
      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.25}
        floatIntensity={reducedMotion ? 0 : 0.32}
      >
        <group
          ref={combRef}
          position={[1.38, 1.02, 0.85]}
          rotation={[0.4, -0.6, 0.55]}
          scale={0.8}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTool('comb');
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredTool(null);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Comb Spine */}
          <mesh position={[0, 0, 0]} material={materials.gold} castShadow>
            <boxGeometry args={[0.68, 0.055, 0.025]} />
          </mesh>
          {/* Comb Teeth */}
          {Array.from({ length: 15 }).map((_, idx) => (
            <mesh
              key={`tooth-${idx}`}
              position={[-0.3 + idx * 0.042, -0.09, 0]}
              material={materials.obsidian}
              castShadow
            >
              <boxGeometry args={[0.014, 0.14, 0.016]} />
            </mesh>
          ))}
        </group>
      </Float>
    </group>
  );
}
