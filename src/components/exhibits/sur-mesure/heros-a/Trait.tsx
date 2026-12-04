"use client";

import { Edges } from "@react-three/drei";
import { INK } from "./kit";

/**
 * Trait d'encre sur les arêtes vives du volume parent (à placer comme enfant d'un <mesh>) :
 * l'effet « maquette dessinée au trait ». Discret : 1 px, encre à ~45 %, seuil d'angle ~28°.
 */
export function Trait({ threshold = 28, opacity = 0.45, visible = false }: { threshold?: number; opacity?: number; visible?: boolean }) {
  // Rendu réaliste de la frise : pas de trait d'encre (visible=true pour retrouver le style maquette).
  if (!visible) return null;
  return <Edges threshold={threshold} color={INK} lineWidth={1} transparent opacity={opacity} depthWrite={false} />;
}
