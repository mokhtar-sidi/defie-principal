"use client";

/**
 * Monde B : la galerie. Un grand hall à colonnade d'arcs de pierre sable et cadres de laiton ; au milieu, sur l'axe,
 * le socle du souvenir de 2046 (la pièce « base lunaire », exposée sous un projecteur) ; au fond, une arche par salle,
 * chacune éclairée à la teinte de sa salle et marquée de son numéro.
 * Géométrie : ./world.ts. Tout est procédural (aucune ressource réseau, aucune photographie).
 */
import { MeshReflectorMaterial } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Dust } from "@/components/three/Dust";
import { COLORS } from "@/components/three/palette";
import { SALLES } from "@/data/collection";
import { Exposition } from "./Exposition";
import { archFrameGeometry, wallGeometry, type Opening } from "./geometry";
import { Spot } from "./Spot";
import { alcoveTexture, glowTexture, patinaTexture, plaqueTexture, plasterTextures, roomGlowTexture, shadowTexture } from "./textures";
import { COLORS_HALL, HALL, farLayout } from "./world";

interface InteriorProps {
  tier: "high" | "low";
  reducedMotion: boolean;
}

const LEN = HALL.zDoor - HALL.zFar;
const X_OUT = HALL.halfW + HALL.thick;
const BAND = 0.11;
const FRAME_D = 0.05;
/** Profondeur de la « salle » lumineuse visible derrière chaque arche. */
const NICHE_D = 2.4;

/** Lueur additive (halo de lampe, flaque de lumière), orientée caméra. */
function Glow({ map, position, scale, color, opacity = 1 }: { map: THREE.Texture; position: [number, number, number]; scale: number | [number, number]; color: string; opacity?: number }) {
  const s: [number, number, number] = typeof scale === "number" ? [scale, scale, 1] : [scale[0], scale[1], 1];
  return (
    <sprite position={position} scale={s} renderOrder={7}>
      <spriteMaterial map={map} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}

/** Vantail de porte verte patinée, articulé sur un bord (angle en radians autour de Y). */
function DoorLeaf({ hinge, w, h, angle, dir, map }: { hinge: [number, number, number]; w: number; h: number; angle: number; dir: 1 | -1; map: THREE.Texture }) {
  return (
    <group position={hinge} rotation={[0, angle, 0]}>
      <mesh position={[(dir * w) / 2, h / 2, 0]}>
        <boxGeometry args={[w, h, 0.07]} />
        <meshStandardMaterial map={map} roughness={0.7} metalness={0.15} envMapIntensity={0.8} />
      </mesh>
      <mesh position={[dir * (w - 0.12), 1.15, 0.07]}>
        <sphereGeometry args={[0.045, 14, 12]} />
        <meshStandardMaterial color={COLORS.brass300} roughness={0.28} metalness={1} envMapIntensity={1.6} />
      </mesh>
    </group>
  );
}

export function Interior({ tier, reducedMotion }: InteriorProps) {
  const high = tier === "high";
  const far = useMemo(() => farLayout(SALLES.length), []);

  /* ── textures ── */
  const tex = useMemo(() => {
    const plaster = plasterTextures();
    plaster.map.repeat.set(1 / 3, 1 / 3);
    plaster.bump.repeat.set(1 / 3, 1 / 3);
    return {
      plaster,
      patina: patinaTexture(),
      glow: glowTexture(),
      shadow: shadowTexture(),
      alcove: alcoveTexture(),
      rooms: SALLES.map((s) => roomGlowTexture(s.teinte)),
      plaques: SALLES.map((s) => plaqueTexture(s.numero)),
    };
  }, []);
  useEffect(
    () => () => {
      tex.plaster.map.dispose();
      tex.plaster.bump.dispose();
      [tex.patina, tex.glow, tex.shadow, tex.alcove, ...tex.rooms, ...tex.plaques].forEach((t) => t.dispose());
    },
    [tex],
  );

  /* ── murs : deux colonnades (huit travées ouvertes), entrée, fond (une arche par salle) ── */
  const geo = useMemo(() => {
    const bays: Opening[] = Array.from({ length: HALL.bayCount }, (_, i) => ({ cx: (i + 0.5) * HALL.bay, w: HALL.openW, spring: HALL.spring }));
    const door: Opening = { cx: 0, w: HALL.doorW, spring: HALL.doorH - HALL.doorW / 2 };
    const openings: Opening[] = far.xs.map((x) => ({ cx: x, w: far.openW, spring: far.spring }));
    return {
      bays,
      door,
      openings,
      wallSide: wallGeometry(0, LEN, HALL.wallH, HALL.thick, bays),
      wallS: wallGeometry(-X_OUT, X_OUT, HALL.wallH, HALL.thick, [door]),
      wallF: wallGeometry(-X_OUT, X_OUT, HALL.wallH, HALL.thick, openings),
      ringBay: bays.map((o) => archFrameGeometry(o, BAND, FRAME_D)),
      ringDoor: archFrameGeometry(door, BAND * 1.4, FRAME_D),
      ringFar: openings.map((o) => archFrameGeometry(o, BAND * 1.3, FRAME_D)),
    };
  }, [far]);
  useEffect(
    () => () => {
      [geo.wallSide, geo.wallS, geo.wallF, geo.ringDoor, ...geo.ringBay, ...geo.ringFar].forEach((g) => g.dispose());
    },
    [geo],
  );

  const wall = (
    <meshStandardMaterial map={tex.plaster.map} bumpMap={tex.plaster.bump} bumpScale={1.2} color="#eadfc8" roughness={0.94} metalness={0} envMapIntensity={0.45} />
  );
  const brass = <meshStandardMaterial color={COLORS.brass200} roughness={0.28} metalness={0.95} envMapIntensity={2} />;

  return (
    <group>
      {/* ── sol, plafond, travées latérales ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, HALL.zFar + LEN / 2]}>
        <planeGeometry args={[2 * 7.4, LEN + 2]} />
        {high ? (
          <MeshReflectorMaterial blur={[260, 70]} resolution={512} mixBlur={1} mixStrength={16} roughness={1} depthScale={1.1} minDepthThreshold={0.4} maxDepthThreshold={1.4} color={COLORS_HALL.floor} metalness={0.55} />
        ) : (
          <meshStandardMaterial color="#1d1813" roughness={0.55} metalness={0.12} envMapIntensity={0.5} />
        )}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.wallH, HALL.zFar + LEN / 2]}>
        <planeGeometry args={[2 * 7.4, LEN + 2]} />
        <meshStandardMaterial color="#1a1511" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 7.4, HALL.wallH / 2, HALL.zFar + LEN / 2]} rotation={[0, (-s * Math.PI) / 2, 0]}>
          <planeGeometry args={[LEN + 2, HALL.wallH]} />
          <meshBasicMaterial map={tex.alcove} />
        </mesh>
      ))}
      {/* poutres du plafond et lampes */}
      {[3, -5, -13, -21].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, HALL.wallH - 0.2, 0]}>
            <boxGeometry args={[2 * 7.4, 0.4, 0.5]} />
            <meshStandardMaterial color="#241b14" roughness={0.9} />
          </mesh>
          <mesh position={[0, HALL.wallH - 0.43, 0]}>
            <boxGeometry args={[1.6, 0.05, 0.34]} />
            <meshBasicMaterial color="#fff0cf" toneMapped={false} />
          </mesh>
          <Glow map={tex.glow} position={[0, HALL.wallH - 0.7, 0]} scale={3.6} color="#ffd9a0" opacity={0.55} />
        </group>
      ))}

      {/* ── mur ouest ── */}
      <group position={[-X_OUT, 0, HALL.zDoor]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.wallSide}>{wall}</mesh>
        {geo.bays.map((_, i) => (
          <mesh key={i} geometry={geo.ringBay[i]} position={[0, 0, HALL.thick]}>
            {brass}
          </mesh>
        ))}
      </group>
      {/* ── mur est ── */}
      <group position={[HALL.halfW, 0, HALL.zDoor]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.wallSide}>{wall}</mesh>
        {geo.bays.map((_, i) => (
          <mesh key={i} geometry={geo.ringBay[i]} position={[0, 0, -FRAME_D]}>
            {brass}
          </mesh>
        ))}
      </group>

      {/* ── mur d'entrée : porte verte ouverte, chambranles de laiton ── */}
      <mesh geometry={geo.wallS} position={[0, 0, HALL.zDoor]}>
        {wall}
      </mesh>
      <mesh geometry={geo.ringDoor} position={[0, 0, HALL.zDoor]} rotation={[0, Math.PI, 0]}>
        {brass}
      </mesh>
      <mesh geometry={geo.ringDoor} position={[0, 0, HALL.zDoor + HALL.thick]}>
        {brass}
      </mesh>
      <DoorLeaf hinge={[-HALL.doorW / 2, 0, HALL.zDoor - 0.1]} w={HALL.doorW / 2 + 0.05} h={2.45} angle={Math.PI - 0.08} dir={1} map={tex.patina} />
      <DoorLeaf hinge={[HALL.doorW / 2, 0, HALL.zDoor - 0.1]} w={HALL.doorW / 2 + 0.05} h={2.45} angle={-(Math.PI - 0.08)} dir={-1} map={tex.patina} />
      <Glow map={tex.glow} position={[0, 1.6, HALL.zDoor + 1.0]} scale={[5, 6]} color="#ffd9a0" opacity={0.28} />

      {/* ── mur du fond : une arche par salle, à la teinte de la salle, marquée de son numéro ── */}
      <mesh geometry={geo.wallF} position={[0, 0, HALL.zFar - HALL.thick]}>
        {wall}
      </mesh>
      {geo.openings.map((o, i) => {
        const nicheH = far.top + 0.35;
        return (
          <group key={SALLES[i].slug}>
            <mesh geometry={geo.ringFar[i]} position={[0, 0, HALL.zFar]}>
              {brass}
            </mesh>
            {/* la salle, derrière l'ouverture : une niche qui brille à sa teinte (sans brouillard : elle reste lisible de loin) */}
            <mesh position={[o.cx, nicheH / 2, HALL.zFar - HALL.thick - NICHE_D / 2]}>
              <boxGeometry args={[far.openW + 0.5, nicheH, NICHE_D]} />
              <meshBasicMaterial map={tex.rooms[i]} side={THREE.BackSide} toneMapped={false} fog={false} />
            </mesh>
            {/* numéro de la salle, gravé sur une plaque de laiton à la clé de voûte */}
            <mesh position={[o.cx, far.top + BAND * 1.3 + 0.34, HALL.zFar + FRAME_D + 0.012]}>
              <planeGeometry args={[0.54, 0.37]} />
              <meshStandardMaterial map={tex.plaques[i]} roughness={0.42} metalness={0.55} envMapIntensity={1.1} />
            </mesh>
            {/* flaque de lumière à la teinte de la salle sur le sol du hall */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[o.cx, 0.02, HALL.zFar + 2.0]} renderOrder={2}>
              <planeGeometry args={[far.bay * 1.55, 4.8]} />
              <meshBasicMaterial map={tex.glow} color={SALLES[i].teinte} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* ── la pièce exposée : le souvenir de 2046 ── */}
      <Exposition shadow={tex.shadow} glow={tex.glow} high={high} reducedMotion={reducedMotion} />

      {/* ── lumières ── */}
      <ambientLight intensity={high ? 0.55 : 0.7} color="#ffe6c4" />
      <pointLight position={[0, 6.0, 2]} intensity={high ? 48 : 40} distance={24} decay={2} color="#ffd9a0" />
      <pointLight position={[0, 6.0, -9]} intensity={high ? 48 : 40} distance={24} decay={2} color="#ffd9a0" />
      {high && <pointLight position={[0, 6.0, -20]} intensity={44} distance={24} decay={2} color="#ffd9a0" />}
      <Spot position={[0, 5.4, -22]} target={[0, 2.2, -26]} intensity={high ? 70 : 55} angle={0.9} penumbra={1} distance={14} color="#ffeccc" />

      <Dust count={high ? 170 : 70} size={[9, 6, 30]} position={[0, 3, -10]} grain={0.016} speed={reducedMotion ? 0 : 1} color="#ffe7b8" />
    </group>
  );
}
