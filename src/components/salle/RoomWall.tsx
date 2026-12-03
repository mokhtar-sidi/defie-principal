"use client";

/**
 * Rotonde de la salle : 18 travées en arcs de pierre sable (appareil de pierre procédural),
 * bannières de la teinte de la salle sur les piles, et — derrière le visiteur — la porte verte de sortie
 * (même porte patinée, mêmes croisillons que sur les photographies de la cour).
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { glyphFor } from "@/components/exhibits/relief/glyphs";
import { COLORS } from "@/components/three/palette";
import { BAYS, WALL_APOTHEM } from "./layout";
import { makeBannerTexture, makeStoneTexture } from "./textures";

export const WALL_H = 6.6;
const SIDE = 2 * WALL_APOTHEM * Math.tan(Math.PI / BAYS); // largeur d'une travée (au nu intérieur)
const OPEN_W = 1.42;
const SPRING = 2.72;
const DEPTH = 0.6;
const STEP = (Math.PI * 2) / BAYS;
const DOOR_BAY = BAYS / 2; // derrière le visiteur

/** Point d'ancrage (monde) de l'étiquette « Sortir », sur la porte. */
export const DOOR_ANCHOR: [number, number, number] = [0, 2.75, WALL_APOTHEM + DEPTH - 0.3];

function makeBayGeometry() {
  const w = SIDE / 2;
  const o = OPEN_W / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(-o, 0);
  shape.lineTo(-o, SPRING);
  shape.absarc(0, SPRING, o, Math.PI, 0, true); // sur le dessus, de gauche à droite
  shape.lineTo(o, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, WALL_H);
  shape.lineTo(-w, WALL_H);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 28,
  });
  g.translate(0, 0, -DEPTH); // face visible en z = 0, fond de niche en z = −DEPTH
  return g;
}

function ArchTransom() {
  // imposte vitrée de la porte : verre nocturne + croisillons de laiton
  const o = OPEN_W / 2;
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-o, 0);
    s.absarc(0, 0, o, Math.PI, 0, true);
    s.lineTo(-o, 0);
    return new THREE.ShapeGeometry(s, 28);
  }, [o]);
  useEffect(() => () => shape.dispose(), [shape]);
  const brass = <meshStandardMaterial color={COLORS.brass400} metalness={1} roughness={0.34} />;
  return (
    <group>
      <mesh geometry={shape}>
        <meshStandardMaterial color="#181a36" emissive="#2a2b5c" emissiveIntensity={0.3} roughness={0.2} metalness={0.2} />
      </mesh>
      <mesh position={[0, o / 2, 0.01]}>
        <boxGeometry args={[0.025, o, 0.025]} />
        {brass}
      </mesh>
      {[-0.55, 0.55].map((a) => (
        <mesh key={a} position={[Math.sin(a) * o * 0.5, Math.cos(a) * o * 0.5, 0.01]} rotation={[0, 0, -a]}>
          <boxGeometry args={[0.02, o, 0.02]} />
          {brass}
        </mesh>
      ))}
      <mesh position={[0, o * 0.5, 0.012]}>
        <torusGeometry args={[o * 0.5, 0.011, 8, 40, Math.PI]} />
        {brass}
      </mesh>
    </group>
  );
}

/** Porte à deux vantaux, vert patiné, poignées de laiton. Origine : seuil, centre de l'ouverture. */
function GreenDoor() {
  const leaf = (sign: 1 | -1) => (
    <group position={[sign * (OPEN_W / 4 + 0.005), 0, 0]}>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[OPEN_W / 2 - 0.02, 2.4, 0.07]} />
        <meshStandardMaterial color="#41725f" roughness={0.62} metalness={0.15} />
      </mesh>
      {/* panneaux en creux */}
      {[0.62, 1.62].map((y, i) => (
        <mesh key={y} position={[0, y, 0.037]}>
          <boxGeometry args={[OPEN_W / 2 - 0.2, i === 0 ? 0.78 : 1.12, 0.012]} />
          <meshStandardMaterial color="#35604f" roughness={0.7} metalness={0.1} />
        </mesh>
      ))}
      {/* poignée */}
      <mesh position={[-sign * 0.2, 1.1, 0.07]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 12]} />
        <meshStandardMaterial color={COLORS.brass300} metalness={1} roughness={0.28} />
      </mesh>
    </group>
  );
  return (
    <group>
      {leaf(1)}
      {leaf(-1)}
      {/* seuil de laiton */}
      <mesh position={[0, 0.012, 0.02]}>
        <boxGeometry args={[OPEN_W + 0.06, 0.024, 0.2]} />
        <meshStandardMaterial color={COLORS.brass500} metalness={1} roughness={0.35} />
      </mesh>
      <group position={[0, 2.4, 0]}>
        <ArchTransom />
        <mesh position={[0, 0.0, 0.0]}>
          <boxGeometry args={[OPEN_W + 0.04, 0.05, 0.08]} />
          <meshStandardMaterial color={COLORS.brass400} metalness={1} roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
}

export function RoomWall({ teinte, icone, numero }: { teinte: string; icone: string; numero: string }) {
  const { stone, wallMat, backMat, bannerTex, bannerMat, bay } = useMemo(() => {
    const stone = makeStoneTexture();
    stone.repeat.set(1 / 1.4, 1 / 1.4);
    const wallMat = new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 1.1, color: "#e3c19b", roughness: 0.96, metalness: 0 });
    const backStone = stone.clone();
    backStone.repeat.set((2 * Math.PI * (WALL_APOTHEM + DEPTH)) / 1.4, WALL_H / 1.4);
    backStone.needsUpdate = true;
    const backMat = new THREE.MeshStandardMaterial({ map: backStone, color: "#bd9a76", roughness: 0.98, metalness: 0, side: THREE.BackSide });
    const bannerTex = makeBannerTexture(teinte, glyphFor(icone), numero);
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
    return { stone, wallMat, backMat, bannerTex, bannerMat, bay: makeBayGeometry() };
  }, [teinte, icone, numero]);

  useEffect(
    () => () => {
      stone.dispose();
      bannerTex.dispose();
      wallMat.dispose();
      backMat.map?.dispose();
      backMat.dispose();
      bannerMat.dispose();
      bay.dispose();
    },
    [stone, bannerTex, wallMat, backMat, bannerMat, bay],
  );

  const bays = useMemo(() => Array.from({ length: BAYS }, (_, k) => k * STEP), []);

  return (
    <group>
      {/* fond des niches : cylindre intérieur */}
      <mesh material={backMat} position={[0, WALL_H / 2 - 0.01, 0]}>
        <cylinderGeometry args={[WALL_APOTHEM + DEPTH, WALL_APOTHEM + DEPTH, WALL_H + 0.02, 72, 1, true]} />
      </mesh>

      {/* travées */}
      {bays.map((beta, k) => (
        <mesh
          key={k}
          geometry={bay}
          material={wallMat}
          position={[WALL_APOTHEM * Math.sin(beta), 0, -WALL_APOTHEM * Math.cos(beta)]}
          rotation={[0, -beta, 0]}
        />
      ))}

      {/* bannières sur les piles (entre deux arcs) */}
      {bays.map((beta, k) => {
        const b = beta + STEP / 2;
        const a = WALL_APOTHEM - 0.03;
        const p: [number, number, number] = [a * Math.sin(b), 0, -a * Math.cos(b)];
        return (
          <group key={`b${k}`} position={p} rotation={[0, -b, 0]}>
            <mesh material={bannerMat} position={[0, WALL_H - 0.55 - 1.85, 0.0]}>
              <planeGeometry args={[0.5, 3.7]} />
            </mesh>
            <mesh position={[0, WALL_H - 0.5, 0.01]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.016, 0.66, 12]} />
              <meshStandardMaterial color={COLORS.brass400} metalness={1} roughness={0.3} />
            </mesh>
            {[-0.33, 0.33].map((dx) => (
              <mesh key={dx} position={[dx, WALL_H - 0.5, 0.01]}>
                <sphereGeometry args={[0.026, 12, 10]} />
                <meshStandardMaterial color={COLORS.brass300} metalness={1} roughness={0.28} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* porte verte de sortie, derrière le visiteur */}
      <group
        position={[WALL_APOTHEM * Math.sin(DOOR_BAY * STEP), 0, -WALL_APOTHEM * Math.cos(DOOR_BAY * STEP)]}
        rotation={[0, -DOOR_BAY * STEP, 0]}
      >
        <group position={[0, 0, -DEPTH + 0.16]}>
          <GreenDoor />
        </group>
      </group>
    </group>
  );
}
