"use client";

/**
 * Monde A : la maquette du musée, dessinée au trait, qui tourne lentement sur un sol ivoire.
 * La maquette vient du kit (components/three/MuseumBuilding) ; la rotation est la nôtre, pour pouvoir
 * ramener la porte verte face à la caméra (+Z) au moment de la plongée sans déplacer le sol ni le quadrillage.
 */
import { useFrame } from "@react-three/fiber";
import { useRef, type MutableRefObject } from "react";
import type * as THREE from "three";
import { MuseumBuilding, MuseumGround } from "@/components/three/MuseumBuilding";
import { smoothstep, type HomeDriver } from "../timeline";

const TAU = Math.PI * 2;
/** Vitesse de rotation (rad/s) : un tour en ≈ 55 s. */
const SPEED = 0.115;

interface ExteriorProps {
  driver: MutableRefObject<HomeDriver>;
  reducedMotion: boolean;
}

export function Exterior({ driver, reducedMotion }: ExteriorProps) {
  const root = useRef<THREE.Group>(null);
  const angle = useRef(0);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const step = Math.min(dt, 0.05);
    if (reducedMotion) {
      angle.current = 0;
    } else {
      // f : 0 en haut de page (la maquette tourne librement) → 1 en approchant de la porte (elle s'aligne sur +Z)
      const f = smoothstep(0.015, 0.1, driver.current.pd);
      angle.current += SPEED * step * (1 - f);
      const aligned = Math.round(angle.current / TAU) * TAU;
      angle.current += (aligned - angle.current) * (1 - Math.exp(-4 * step)) * f;
    }
    g.rotation.y = angle.current;
  });

  return (
    <>
      <MuseumGround />
      <group ref={root}>
        <MuseumBuilding ground={false} atmosphere={false} autoRotate={0} shellOpacity={0.4} />
      </group>
    </>
  );
}
