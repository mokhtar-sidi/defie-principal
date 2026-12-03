"use client";

/**
 * Le rover Curiosity (2012) — pièce documentée, maquette au ≈ 1:3,6 (≈ 0,85 m de long, 0,62 m au sommet du mât).
 * Six roues sur suspension à balancier et bogie, caisse ivoire, mât et tête de caméras (ChemCam), antenne grand gain sur cardan,
 * générateur MMRTG incliné à l'arrière, bras robotique replié devant.
 * `explode` (0 → 1) : le bras se déplie et pose son foret au sol devant le rover.
 * Origine = centre de l'empattement, au sol ; 1 unité = 1 m.
 */
import { useMemo } from "react";
import type { ExhibitProps } from "../types";
import { CURIOSITY, armPose, curiosityGeometry } from "./heros-a/curiosity";
import { makePalette, useMaterials } from "./heros-a/kit";
import { Trait } from "./heros-a/Trait";

export default function Curiosity({ explode = 0 }: ExhibitProps) {
  const g = curiosityGeometry();
  const m = useMaterials(makePalette);
  const arm = useMemo(() => armPose(explode), [explode]);
  return (
    <group rotation={[0, CURIOSITY.yaw, 0]}>
      <group scale={CURIOSITY.scale}>
        <mesh geometry={g.ivory} material={m.ivory} castShadow receiveShadow>
          <Trait />
        </mesh>
        <mesh geometry={g.bone} material={m.bone} castShadow receiveShadow>
          <Trait />
        </mesh>
        <mesh geometry={g.dark} material={m.anthracite} castShadow receiveShadow />
        <mesh geometry={g.graphite} material={m.graphite} castShadow receiveShadow />
        <mesh geometry={g.wheels} material={m.anthracite} castShadow receiveShadow />
        <mesh geometry={g.brass} material={m.brass} castShadow />
        <mesh geometry={g.glass} material={m.glass} />

        {/* bras robotique : épaule → coude → poignet → tourelle d'outils */}
        <mesh geometry={g.upperArm} material={m.bone} position={arm.S} quaternion={arm.q1} castShadow>
          <Trait />
        </mesh>
        <mesh geometry={g.elbow} material={m.anthracite} position={arm.E} castShadow />
        <mesh geometry={g.forearm} material={m.bone} position={arm.E} quaternion={arm.q2} castShadow>
          <Trait />
        </mesh>
        <group position={arm.W} rotation={[0, arm.turretYaw, 0]}>
          <mesh geometry={g.wrist} material={m.brass} castShadow />
          <mesh geometry={g.turretDark} material={m.anthracite} castShadow />
          <mesh geometry={g.turretGraphite} material={m.graphite} castShadow />
          <mesh geometry={g.turretBone} material={m.bone} castShadow>
            <Trait />
          </mesh>
          <mesh geometry={g.turretBrass} material={m.brass} />
          <mesh geometry={g.turretGlass} material={m.glass} />
        </group>
      </group>
    </group>
  );
}
