'use client';

import { MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

interface SalonEnvironmentProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

export function SalonEnvironment({
  isMobile,
  reducedMotion,
}: SalonEnvironmentProps) {
  const materials = useMemo(() => {
    const goldFrame = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C9A46A'),
      roughness: 0.24,
      metalness: 0.92,
    });

    const mirrorGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#131620'),
      roughness: 0.06,
      metalness: 0.94,
      reflectivity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    });

    const darkMarble = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0E1017'),
      roughness: 0.28,
      metalness: 0.35,
    });

    const amberGlass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#6D4A1E'),
      roughness: 0.12,
      metalness: 0.1,
      transmission: 0.45,
      transparent: true,
      opacity: 0.85,
    });

    return { goldFrame, mirrorGlass, darkMarble, amberGlass };
  }, []);

  return (
    <group>
      {/* 1. ARCHITECTURAL REFLECTIVE FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        {isMobile ? (
          <meshStandardMaterial
            color="#0A0B10"
            roughness={0.22}
            metalness={0.65}
          />
        ) : (
          <MeshReflectorMaterial
            blur={[260, 80]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={26}
            roughness={0.42}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0A0B10"
            metalness={0.6}
            mirror={0.45}
          />
        )}
      </mesh>

      {/* Recessed Architectural Gold Floor Rings around the Chair */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.47, 96]} />
        <meshBasicMaterial color="#C9A46A" transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.115, 96]} />
        <meshBasicMaterial color="#E8D4B0" transparent opacity={0.14} />
      </mesh>

      {/* 2. LARGE ILLUMINATED ARCHITECTURAL SALON MIRROR */}
      <group position={[0, 2.15, -2.25]}>
        {/* Outer Champagne Gold Frame */}
        <mesh castShadow material={materials.goldFrame}>
          <boxGeometry args={[2.56, 3.36, 0.08]} />
        </mesh>

        {/* Inner Dark Mirror Glass Surface */}
        <mesh position={[0, 0, 0.045]} material={materials.mirrorGlass}>
          <planeGeometry args={[2.36, 3.16]} />
        </mesh>

        {/* Illuminated Warm Champagne LED Halo Rim */}
        <mesh position={[0, 1.56, 0.05]}>
          <boxGeometry args={[2.36, 0.025, 0.02]} />
          <meshStandardMaterial
            color="#FFF4DC"
            emissive="#E8D4B0"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[0, -1.56, 0.05]}>
          <boxGeometry args={[2.36, 0.025, 0.02]} />
          <meshStandardMaterial
            color="#FFF4DC"
            emissive="#E8D4B0"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[-1.17, 0, 0.05]}>
          <boxGeometry args={[0.025, 3.14, 0.02]} />
          <meshStandardMaterial
            color="#FFF4DC"
            emissive="#E8D4B0"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[1.17, 0, 0.05]}>
          <boxGeometry args={[0.025, 3.14, 0.02]} />
          <meshStandardMaterial
            color="#FFF4DC"
            emissive="#E8D4B0"
            emissiveIntensity={2.2}
          />
        </mesh>

        {/* Subtle Vertical Wall Slats Flanking the Mirror */}
        {[-1.75, -1.58, 1.58, 1.75].map((xPos) => (
          <mesh
            key={`slat-${xPos}`}
            position={[xPos, -0.1, -0.12]}
            material={materials.darkMarble}
          >
            <boxGeometry args={[0.08, 4.2, 0.14]} />
          </mesh>
        ))}

        {/* Floating Vanity Console Shelf */}
        <group position={[0, -1.78, 0.28]}>
          <mesh castShadow receiveShadow material={materials.darkMarble}>
            <boxGeometry args={[2.4, 0.11, 0.56]} />
          </mesh>
          <mesh position={[0, 0.058, 0.27]} material={materials.goldFrame}>
            <boxGeometry args={[2.4, 0.015, 0.02]} />
          </mesh>

          {/* Luxury Apothecary Bottles on Vanity */}
          <group position={[-0.78, 0.21, 0]}>
            <mesh castShadow material={materials.amberGlass}>
              <cylinderGeometry args={[0.065, 0.07, 0.3, 24]} />
            </mesh>
            <mesh position={[0, 0.18, 0]} material={materials.goldFrame}>
              <cylinderGeometry args={[0.028, 0.028, 0.07, 16]} />
            </mesh>
          </group>
          <group position={[-0.58, 0.17, 0.06]}>
            <mesh castShadow material={materials.amberGlass}>
              <cylinderGeometry args={[0.05, 0.052, 0.22, 24]} />
            </mesh>
            <mesh position={[0, 0.14, 0]} material={materials.goldFrame}>
              <cylinderGeometry args={[0.022, 0.022, 0.06, 16]} />
            </mesh>
          </group>
          {/* Minimalist Gold Vanity Diffuser */}
          <group position={[0.75, 0.15, 0.04]}>
            <mesh castShadow material={materials.goldFrame}>
              <cylinderGeometry args={[0.06, 0.07, 0.18, 24]} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.035, 16, 16]} />
              <meshStandardMaterial
                color="#FFE6B8"
                emissive="#E8D4B0"
                emissiveIntensity={1.5}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* 3. ENVIRONMENTAL ATMOSPHERIC PARTICLES */}
      {!reducedMotion && (
        <Sparkles
          count={isMobile ? 28 : 55}
          scale={[6.5, 4.2, 5.5]}
          position={[0, 2.0, 0]}
          size={1.6}
          speed={0.22}
          opacity={0.42}
          color="#E8D4B0"
        />
      )}
    </group>
  );
}
