'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

interface BarberChairProps {
  scrollProgress: number;
  reclined: boolean;
  onToggleRecline?: () => void;
}

export function BarberChair({
  scrollProgress,
  reclined,
  onToggleRecline,
}: BarberChairProps) {
  const chairGroupRef = useRef<THREE.Group>(null);
  const upperSwivelRef = useRef<THREE.Group>(null);
  const backrestRef = useRef<THREE.Group>(null);
  const calfRestRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  // Shared luxury PBR materials
  const materials = useMemo(() => {
    const leather = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#14161D'),
      roughness: 0.42,
      metalness: 0.06,
      clearcoat: 0.25,
      clearcoatRoughness: 0.48,
    });

    const quiltedLeather = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1A1D27'),
      roughness: 0.46,
      metalness: 0.08,
      clearcoat: 0.2,
      clearcoatRoughness: 0.55,
    });

    const champagneGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C9A46A'),
      roughness: 0.22,
      metalness: 0.92,
    });

    const brushedBronze = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#9F7D49'),
      roughness: 0.34,
      metalness: 0.88,
    });

    const darkChrome = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2A2E39'),
      roughness: 0.16,
      metalness: 0.95,
    });

    const rubberPad = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0B0C10'),
      roughness: 0.82,
      metalness: 0.05,
    });

    return {
      leather,
      quiltedLeather,
      champagneGold,
      brushedBronze,
      darkChrome,
      rubberPad,
    };
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (chairGroupRef.current) {
      // Scroll-driven showcase rotation + subtle idle presence
      const targetRotY = -0.35 + scrollProgress * 0.72 + Math.sin(t * 0.35) * 0.04;
      chairGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        chairGroupRef.current.rotation.y,
        targetRotY,
        Math.min(1, delta * 4),
      );
    }

    if (upperSwivelRef.current) {
      // Micro hydraulic float
      upperSwivelRef.current.position.y = Math.sin(t * 1.1) * 0.008;
    }

    if (backrestRef.current) {
      const targetRecline = reclined ? -0.46 : -0.16;
      backrestRef.current.rotation.x = THREE.MathUtils.lerp(
        backrestRef.current.rotation.x,
        targetRecline,
        Math.min(1, delta * 5),
      );
    }

    if (calfRestRef.current) {
      const targetLeg = reclined ? 0.65 : 0.06;
      calfRestRef.current.rotation.x = THREE.MathUtils.lerp(
        calfRestRef.current.rotation.x,
        targetLeg,
        Math.min(1, delta * 5),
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
      {/* 1. HEAVY HYDRAULIC BASE PLATE */}
      <mesh position={[0, 0.03, 0]} receiveShadow castShadow material={materials.darkChrome}>
        <cylinderGeometry args={[0.72, 0.78, 0.06, 48]} />
      </mesh>
      <mesh position={[0, 0.065, 0]} receiveShadow castShadow material={materials.champagneGold}>
        <cylinderGeometry args={[0.65, 0.7, 0.025, 48]} />
      </mesh>
      {/* Recessed gold ring */}
      <mesh
        position={[0, 0.079, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.champagneGold}
      >
        <torusGeometry args={[0.56, 0.012, 16, 64]} />
      </mesh>
      {/* Hover glow ring on base */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.79, 0.83, 64]} />
        <meshBasicMaterial
          color="#C9A46A"
          transparent
          opacity={hovered ? 0.65 : 0.22}
        />
      </mesh>

      {/* Hydraulic Cylinder Column */}
      <mesh position={[0, 0.28, 0]} castShadow material={materials.darkChrome}>
        <cylinderGeometry args={[0.14, 0.16, 0.42, 32]} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow material={materials.champagneGold}>
        <cylinderGeometry args={[0.095, 0.095, 0.34, 32]} />
      </mesh>
      {/* Pump Collar */}
      <mesh position={[0, 0.36, 0]} castShadow material={materials.brushedBronze}>
        <cylinderGeometry args={[0.165, 0.165, 0.05, 32]} />
      </mesh>

      {/* Hydraulic Foot Pump Lever */}
      <group position={[0, 0.16, -0.18]} rotation={[0.12, 0, 0]}>
        <mesh position={[0.25, 0, -0.22]} rotation={[0, 0.6, 0]} castShadow material={materials.champagneGold}>
          <boxGeometry args={[0.04, 0.03, 0.56]} />
        </mesh>
        <mesh position={[0.42, 0.01, -0.45]} rotation={[0, 0.6, 0]} castShadow material={materials.rubberPad}>
          <boxGeometry args={[0.12, 0.035, 0.08]} />
        </mesh>
      </group>

      {/* 2. SWIVELING UPPER CHASSIS */}
      <group ref={upperSwivelRef}>
        {/* Under-seat Champagne Gold Frame */}
        <mesh position={[0, 0.64, 0.02]} castShadow material={materials.champagneGold}>
          <boxGeometry args={[0.88, 0.07, 0.84]} />
        </mesh>
        <mesh position={[0, 0.61, 0.02]} castShadow material={materials.darkChrome}>
          <cylinderGeometry args={[0.22, 0.18, 0.08, 24]} />
        </mesh>

        {/* Main Sculpted Seat Cushion */}
        <mesh position={[0, 0.75, 0.03]} castShadow receiveShadow material={materials.leather}>
          <boxGeometry args={[0.86, 0.18, 0.82]} />
        </mesh>
        {/* Front Rounded Seat Waterfall Bolster */}
        <mesh
          position={[0, 0.74, 0.43]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          material={materials.leather}
        >
          <cylinderGeometry args={[0.09, 0.09, 0.86, 24]} />
        </mesh>

        {/* Tufted Seat Channel Ribs */}
        {[-0.27, -0.09, 0.09, 0.27].map((xPos) => (
          <mesh
            key={`seat-rib-${xPos}`}
            position={[xPos, 0.845, 0.04]}
            castShadow
            material={materials.quiltedLeather}
          >
            <boxGeometry args={[0.15, 0.03, 0.76]} />
          </mesh>
        ))}

        {/* Seat Gold Trim Piping */}
        <mesh position={[0.435, 0.78, 0.03]} material={materials.champagneGold}>
          <boxGeometry args={[0.018, 0.02, 0.8]} />
        </mesh>
        <mesh position={[-0.435, 0.78, 0.03]} material={materials.champagneGold}>
          <boxGeometry args={[0.018, 0.02, 0.8]} />
        </mesh>

        {/* 3. RECLINING BACKREST ASSEMBLY */}
        <group ref={backrestRef} position={[0, 0.82, -0.35]}>
          {/* Rear Brushed Gold Spine & Hinge */}
          <mesh position={[0, 0.42, -0.08]} castShadow material={materials.brushedBronze}>
            <boxGeometry args={[0.76, 0.94, 0.05]} />
          </mesh>
          {/* Main Leather Backrest */}
          <mesh position={[0, 0.44, 0.02]} castShadow receiveShadow material={materials.leather}>
            <boxGeometry args={[0.8, 0.96, 0.16]} />
          </mesh>
          {/* Curved Side Bolsters */}
          <mesh position={[-0.38, 0.44, 0.07]} castShadow material={materials.leather}>
            <boxGeometry args={[0.1, 0.9, 0.18]} />
          </mesh>
          <mesh position={[0.38, 0.44, 0.07]} castShadow material={materials.leather}>
            <boxGeometry args={[0.1, 0.9, 0.18]} />
          </mesh>

          {/* Backrest Channel Quilting */}
          {[0.18, 0.34, 0.5, 0.66, 0.82].map((yPos) => (
            <mesh
              key={`back-rib-${yPos}`}
              position={[0, yPos, 0.105]}
              castShadow
              material={materials.quiltedLeather}
            >
              <boxGeometry args={[0.62, 0.11, 0.035]} />
            </mesh>
          ))}

          {/* Gold Vertical Trim Accent Bars on Backrest */}
          <mesh position={[-0.415, 0.44, 0.02]} material={materials.champagneGold}>
            <boxGeometry args={[0.022, 0.94, 0.15]} />
          </mesh>
          <mesh position={[0.415, 0.44, 0.02]} material={materials.champagneGold}>
            <boxGeometry args={[0.022, 0.94, 0.15]} />
          </mesh>
          <mesh position={[0, 0.925, 0.02]} material={materials.champagneGold}>
            <boxGeometry args={[0.85, 0.025, 0.16]} />
          </mesh>

          {/* Telescoping Headrest Stalks */}
          <mesh position={[-0.12, 1.04, -0.01]} castShadow material={materials.champagneGold}>
            <cylinderGeometry args={[0.018, 0.018, 0.28, 16]} />
          </mesh>
          <mesh position={[0.12, 1.04, -0.01]} castShadow material={materials.champagneGold}>
            <cylinderGeometry args={[0.018, 0.018, 0.28, 16]} />
          </mesh>

          {/* Sculpted Headrest Cushion */}
          <group position={[0, 1.2, 0.03]}>
            <mesh castShadow material={materials.leather}>
              <boxGeometry args={[0.44, 0.22, 0.15]} />
            </mesh>
            <mesh
              position={[0, 0, 0.06]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
              material={materials.quiltedLeather}
            >
              <cylinderGeometry args={[0.085, 0.085, 0.42, 24]} />
            </mesh>
            <mesh position={[0, -0.115, 0]} material={materials.champagneGold}>
              <boxGeometry args={[0.45, 0.018, 0.14]} />
            </mesh>
          </group>
        </group>

        {/* 4. SCULPTED ARMRESTS & RECLINE HANDLE */}
        {[-1, 1].map((side) => (
          <group key={`arm-${side}`} position={[side * 0.49, 0.86, 0.02]}>
            {/* Vertical Swept Gold Support */}
            <mesh position={[0, -0.14, -0.12]} rotation={[0.18, 0, 0]} castShadow material={materials.champagneGold}>
              <boxGeometry args={[0.045, 0.34, 0.08]} />
            </mesh>
            <mesh position={[0, -0.13, 0.22]} rotation={[-0.14, 0, 0]} castShadow material={materials.champagneGold}>
              <boxGeometry args={[0.045, 0.32, 0.07]} />
            </mesh>
            {/* Horizontal Gold Arm Frame */}
            <mesh position={[0, 0.02, 0.05]} castShadow material={materials.champagneGold}>
              <boxGeometry args={[0.09, 0.045, 0.72]} />
            </mesh>
            {/* Padded Leather Arm Top */}
            <mesh position={[0, 0.065, 0.06]} castShadow material={materials.leather}>
              <boxGeometry args={[0.11, 0.06, 0.66]} />
            </mesh>
            {/* Front Rounded End Cap */}
            <mesh
              position={[0, 0.06, 0.39]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
              material={materials.champagneGold}
            >
              <cylinderGeometry args={[0.034, 0.034, 0.11, 16]} />
            </mesh>
          </group>
        ))}

        {/* Recline Lever (Right Side) */}
        <group position={[0.52, 0.68, -0.14]} rotation={[reclined ? -0.5 : 0.2, 0, 0]}>
          <mesh position={[0.04, 0, -0.06]} castShadow material={materials.champagneGold}>
            <cylinderGeometry args={[0.014, 0.014, 0.26, 12]} />
          </mesh>
          <mesh position={[0.04, 0.13, -0.06]} material={materials.rubberPad}>
            <sphereGeometry args={[0.028, 16, 16]} />
          </mesh>
        </group>

        {/* 5. ARTICULATED CALF REST & FOOTREST */}
        <group ref={calfRestRef} position={[0, 0.64, 0.44]}>
          {/* Twin Chrome Extension Arms */}
          <mesh position={[-0.28, -0.24, 0.08]} rotation={[-0.2, 0, 0]} castShadow material={materials.champagneGold}>
            <boxGeometry args={[0.035, 0.48, 0.04]} />
          </mesh>
          <mesh position={[0.28, -0.24, 0.08]} rotation={[-0.2, 0, 0]} castShadow material={materials.champagneGold}>
            <boxGeometry args={[0.035, 0.48, 0.04]} />
          </mesh>
          {/* Padded Calf Cushion */}
          <mesh position={[0, -0.18, 0.11]} rotation={[-0.2, 0, 0]} castShadow material={materials.quiltedLeather}>
            <boxGeometry args={[0.64, 0.26, 0.07]} />
          </mesh>
          {/* Lower Footplate Assembly */}
          <group position={[0, -0.49, 0.24]}>
            <mesh castShadow material={materials.champagneGold}>
              <boxGeometry args={[0.66, 0.04, 0.28]} />
            </mesh>
            <mesh position={[0, 0.024, 0]} material={materials.rubberPad}>
              <boxGeometry args={[0.56, 0.015, 0.22]} />
            </mesh>
            {/* Support Roller */}
            <mesh
              position={[0, -0.04, 0.1]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.darkChrome}
            >
              <cylinderGeometry args={[0.022, 0.022, 0.58, 16]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
