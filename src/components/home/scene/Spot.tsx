"use client";

import { useMemo } from "react";
import * as THREE from "three";

interface SpotProps {
  position: [number, number, number];
  /** Point visé, dans le même repère que `position` (le parent). */
  target: [number, number, number];
  intensity?: number;
  angle?: number;
  penumbra?: number;
  distance?: number;
  color?: string;
}

/** Projecteur avec cible : la cible est un objet de la scène (nécessaire pour que Three.js la mette à jour). */
export function Spot({ position, target, intensity = 40, angle = 0.5, penumbra = 0.85, distance = 14, color = "#ffdca3" }: SpotProps) {
  const t = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <spotLight position={position} target={t} intensity={intensity} angle={angle} penumbra={penumbra} distance={distance} decay={2} color={color} />
      <primitive object={t} position={target} />
    </>
  );
}
