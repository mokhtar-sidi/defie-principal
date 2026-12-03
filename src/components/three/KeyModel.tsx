"use client";

/**
 * ⚠️ STUB provisoire (écrit par le lead) — sera REMPLACÉ par l'agent « clé » avec le vrai modèle
 * reconstitué d'après la photographie (silhouette, usure, laiton brossé).
 * Contrat à conserver : export par défaut, props ExhibitProps, origine = centre de la base,
 * la clé repose À PLAT sur le dessus du socle (y ≥ 0), taille réelle ≈ 7 cm (1 unité = 1 m).
 */
import type { ExhibitProps } from "@/components/exhibits/types";
import { COLORS } from "./palette";

export default function KeyModel(_props: ExhibitProps) {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={1}>
      {/* anneau (tête) */}
      <mesh position={[0, 0.026, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.004, 40]} />
        <meshStandardMaterial color={COLORS.brass400} roughness={0.4} metalness={1} />
      </mesh>
      {/* tige */}
      <mesh position={[0, -0.006, 0]} castShadow>
        <boxGeometry args={[0.006, 0.05, 0.004]} />
        <meshStandardMaterial color={COLORS.brass400} roughness={0.4} metalness={1} />
      </mesh>
      {/* dents */}
      {[-0.02, -0.014, -0.008].map((y, i) => (
        <mesh key={i} position={[0.004, y, 0]} castShadow>
          <boxGeometry args={[0.005, 0.004, 0.004]} />
          <meshStandardMaterial color={COLORS.brass400} roughness={0.4} metalness={1} />
        </mesh>
      ))}
      {/* porte-clés ivoire */}
      <mesh position={[0.026, 0.03, 0]} rotation={[0, 0, -0.5]} castShadow>
        <boxGeometry args={[0.02, 0.044, 0.003]} />
        <meshStandardMaterial color={COLORS.ivory} roughness={0.6} metalness={0} />
      </mesh>
    </group>
  );
}
