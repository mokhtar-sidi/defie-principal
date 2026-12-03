"use client";

/**
 * Vitrine de verre pour les très petits objets (médaille, bague, composant) : cloche rectangulaire,
 * arêtes de laiton, embase. Origine = dessus du socle, centre. Les enfants se posent à l'intérieur.
 */
import type { ReactNode } from "react";
import * as THREE from "three";
import { COLORS } from "@/components/three/palette";

export function Vitrine({ w, d, h, children }: { w: number; d: number; h: number; children?: ReactNode }) {
  const t = 0.0055; // épaisseur des arêtes
  const hw = w / 2;
  const hd = d / 2;
  const brass = <meshStandardMaterial color={COLORS.brass300} metalness={1} roughness={0.26} />;
  return (
    <group>
      {/* embase de laiton */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[w + 0.03, 0.012, d + 0.03]} />
        {brass}
      </mesh>
      {/* le contenu */}
      <group position={[0, 0.012, 0]}>{children}</group>
      {/* arêtes verticales */}
      {([-1, 1] as const).flatMap((sx) =>
        ([-1, 1] as const).map((sz) => (
          <mesh key={`v${sx}${sz}`} position={[sx * hw, h / 2 + 0.006, sz * hd]}>
            <boxGeometry args={[t, h, t]} />
            {brass}
          </mesh>
        )),
      )}
      {/* cadre du haut */}
      {([-1, 1] as const).map((s) => (
        <mesh key={`tx${s}`} position={[0, h + 0.006, s * hd]}>
          <boxGeometry args={[w + t, t, t]} />
          {brass}
        </mesh>
      ))}
      {([-1, 1] as const).map((s) => (
        <mesh key={`tz${s}`} position={[s * hw, h + 0.006, 0]}>
          <boxGeometry args={[t, t, d + t]} />
          {brass}
        </mesh>
      ))}
      {/* verre : très peu opaque, il ne garde que ses reflets */}
      <mesh position={[0, h / 2 + 0.006, 0]} renderOrder={8}>
        <boxGeometry args={[w, h, d]} />
        <meshPhysicalMaterial
          color="#dfeaf0"
          transparent
          opacity={0.1}
          roughness={0.04}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
