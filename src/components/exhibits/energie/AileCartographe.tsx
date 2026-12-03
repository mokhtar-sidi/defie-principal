"use client";

/** ⚠️ STUB provisoire — à remplacer par l'agent « exhibits » (voir docs/CONTRACT.md, contrat ExhibitProps). */
import type { ExhibitProps } from "../types";

export default function AileCartographe(_props: ExhibitProps) {
  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.4, 0.24, 0.3]} />
        <meshStandardMaterial color="#c79d48" roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  );
}
