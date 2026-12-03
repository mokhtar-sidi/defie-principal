"use client";

/**
 * Le premier étage de la Falcon 9 posé debout après son retour (2015) — pièce documentée, maquette au 1:42
 * (≈ 1,06 m de haut avec l'aire d'atterrissage). Réservoir blanc à suie légère, interétage sombre à 4 ailerons en grille,
 * 4 pieds déployés, jupe des 9 moteurs, aire circulaire en béton cerclée de laiton.
 * `explode` (0 → 1) : éclaté — l'interétage se lève (dôme du réservoir visible), la jupe des moteurs descend.
 * Origine = centre de la base de l'aire ; 1 unité = 1 m.
 */
import { useMemo } from "react";
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { FALCON, falconGeometry, falconTextures } from "./heros-a/falcon";
import { BEHIND_LINES, makePalette, useMaterials } from "./heros-a/kit";
import { Trait } from "./heros-a/Trait";

function makeFalconMaterials() {
  const t = falconTextures();
  return {
    ...makePalette(),
    hull: new THREE.MeshStandardMaterial({ map: t.hull, color: "#ffffff", roughness: 0.8, metalness: 0, ...BEHIND_LINES }),
    concrete: new THREE.MeshStandardMaterial({ map: t.pad, color: "#ffffff", roughness: 0.92, metalness: 0 }),
    nozzle: new THREE.MeshStandardMaterial({ color: "#3a3a40", roughness: 0.5, metalness: 0.55, side: THREE.DoubleSide }),
  };
}

export default function Falcon9({ explode = 0 }: ExhibitProps) {
  const g = falconGeometry();
  const m = useMaterials(makeFalconMaterials);
  const e = useMemo(() => {
    const x = Math.min(1, Math.max(0, explode));
    return x * x * (3 - 2 * x);
  }, [explode]);
  return (
    <group rotation={[0, FALCON.yaw, 0]} scale={FALCON.scale}>
      {/* aire d'atterrissage */}
      <mesh geometry={g.padTop} material={m.concrete} receiveShadow />
      <mesh geometry={g.padSide} material={m.bone} castShadow receiveShadow>
        <Trait />
      </mesh>

      {/* fût, gaine de câbles, anneaux, pieds */}
      <mesh geometry={g.hull} material={m.hull} castShadow receiveShadow>
        <Trait />
      </mesh>
      <mesh geometry={g.ivory} material={m.ivory} castShadow receiveShadow>
        <Trait />
      </mesh>
      <mesh geometry={g.darkLow} material={m.anthracite} castShadow receiveShadow />
      <mesh geometry={g.brassLow} material={m.brass} castShadow receiveShadow />

      {/* interétage et ailerons en grille */}
      <group position={[0, FALCON.liftTop * e, 0]}>
        <mesh geometry={g.darkTop} material={m.anthracite} castShadow receiveShadow />
      </group>

      {/* jupe des moteurs */}
      <group position={[0, -FALCON.dropEngines * e, 0]}>
        <mesh geometry={g.shield} material={m.anthracite} castShadow />
        <mesh geometry={g.nozzles} material={m.nozzle} castShadow />
        <mesh geometry={g.collars} material={m.brass} castShadow />
      </group>
    </group>
  );
}
