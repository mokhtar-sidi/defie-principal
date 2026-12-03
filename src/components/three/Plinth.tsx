"use client";

import type { ReactNode } from "react";
import { COLORS } from "./palette";

interface PlinthProps {
  position?: [number, number, number];
  /** Rayon (socle rond) ou demi-largeur (socle carré), en mètres de scène. */
  radius?: number;
  height?: number;
  round?: boolean;
  /** Plaque de laiton sur la face avant (le texte du cartel est dans le DOM). */
  plate?: boolean;
  /** Sélection : anneau vert vif Équipe 404 (réservé à la sélection). */
  selected?: boolean;
  children?: ReactNode;
}

/** Socle de musée : pierre sombre, liseré de laiton, anneau vert vif si sélectionné. Les enfants se posent sur le dessus (y = 0). */
export function Plinth({ position = [0, 0, 0], radius = 0.42, height = 0.9, round = true, plate = true, selected = false, children }: PlinthProps) {
  const stone = (
    <meshStandardMaterial color="#262632" roughness={0.3} metalness={0.3} envMapIntensity={1.3} />
  );
  const brass = <meshStandardMaterial color={COLORS.brass300} roughness={0.26} metalness={1} envMapIntensity={1.6} />;
  return (
    <group position={position}>
      {/* corps */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        {round ? <cylinderGeometry args={[radius, radius * 1.04, height, 64]} /> : <boxGeometry args={[radius * 2, height, radius * 2]} />}
        {stone}
      </mesh>
      {/* liseré de laiton */}
      {/* Bandeau de laiton : son dessus est 1 mm SOUS celui du fût (sinon z-fighting en plongée). */}
      <mesh position={[0, height - 0.013, 0]}>
        {round ? <cylinderGeometry args={[radius * 1.015, radius * 1.015, 0.024, 64]} /> : <boxGeometry args={[radius * 2.03, 0.024, radius * 2.03]} />}
        {brass}
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        {round ? <cylinderGeometry args={[radius * 1.06, radius * 1.06, 0.04, 64]} /> : <boxGeometry args={[radius * 2.1, 0.04, radius * 2.1]} />}
        {brass}
      </mesh>
      {/* plaque */}
      {plate && (
        <mesh position={[0, height * 0.42, round ? radius * 1.035 : radius + 0.004]} rotation={[-0.06, 0, 0]}>
          <boxGeometry args={[radius * 1.1, height * 0.16, 0.012]} />
          {brass}
        </mesh>
      )}
      {/* anneau de sélection */}
      {selected && (
        <mesh position={[0, height + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[round ? radius * 0.96 : radius * 0.98, 0.008, 12, 96]} />
          <meshBasicMaterial color={COLORS.lime} toneMapped={false} />
        </mesh>
      )}
      {/* dessus : les enfants se posent à y = hauteur */}
      <group position={[0, height, 0]}>{children}</group>
    </group>
  );
}
