'use client';

import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface SceneLightingProps {
  mood: 'atelier' | 'noir';
  isMobile: boolean;
}

export function SceneLighting({ mood, isMobile }: SceneLightingProps) {
  const accentLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.SpotLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (accentLightRef.current) {
      accentLightRef.current.position.x = Math.sin(t * 0.45) * 2.4;
      accentLightRef.current.position.y = 2.6 + Math.cos(t * 0.6) * 0.25;
      accentLightRef.current.intensity =
        (mood === 'atelier' ? 14 : 9) + Math.sin(t * 1.4) * 1.5;
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity =
        (mood === 'atelier' ? 32 : 42) + Math.cos(t * 0.9) * 2;
    }
  });

  return (
    <>
      <color attach="background" args={['#08090D']} />
      <fog attach="fog" args={['#08090D', 6.5, 16]} />

      {/* Soft base ambient fill */}
      <ambientLight intensity={mood === 'atelier' ? 0.38 : 0.22} color="#E8D4B0" />

      {/* Main Champagne Gold Key Spotlight */}
      <spotLight
        position={[3.8, 5.5, 4.2]}
        angle={0.42}
        penumbra={0.85}
        intensity={mood === 'atelier' ? 58 : 48}
        color={mood === 'atelier' ? '#F3D8A8' : '#E5C68D'}
        castShadow={!isMobile}
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-bias={-0.0004}
      />

      {/* Cool Architectural Slate Rim Light */}
      <spotLight
        ref={rimLightRef}
        position={[-4.2, 4.2, -2.5]}
        angle={0.5}
        penumbra={0.9}
        intensity={mood === 'atelier' ? 32 : 42}
        color="#7C94C4"
      />

      {/* Animated Warm Gold Fill Light */}
      <pointLight
        ref={accentLightRef}
        position={[0, 2.6, 2.2]}
        intensity={mood === 'atelier' ? 14 : 9}
        distance={9}
        decay={2}
        color="#C9A46A"
      />

      {/* Mirror Halo Backlight */}
      <pointLight
        position={[0, 2.1, -1.6]}
        intensity={mood === 'atelier' ? 10 : 14}
        distance={7}
        decay={2}
        color="#E8D4B0"
      />

      {/* Procedural Studio Reflection Environment (No external HDRI fetch) */}
      <Environment resolution={isMobile ? 128 : 256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#F8E6C6"
            scale={[10, 3, 1]}
            position={[0, 5, -5]}
          />
          <Lightformer
            form="ring"
            intensity={1.8}
            color="#C9A46A"
            scale={[5, 5, 1]}
            position={[-5, 2, 2]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#9BB1DA"
            scale={[8, 2, 1]}
            position={[6, 2, 2]}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            color="#E8D4B0"
            scale={[12, 4, 1]}
            position={[0, -4, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>
      </Environment>

      {/* Ground Contact Shadow */}
      {!isMobile && (
        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.7}
          scale={9}
          blur={2.1}
          far={4}
          color="#000000"
        />
      )}
    </>
  );
}
