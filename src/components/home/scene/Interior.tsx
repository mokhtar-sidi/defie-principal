"use client";

/**
 * Monde B : la galerie. Un grand hall à colonnade d'arcs de pierre sable, cadres de laiton, portrait de la gardienne
 * sur le mur ouest, vitrine de la clé au milieu, et au fond trois arches qui ouvrent sur les salles
 * Énergie (porte verte entrouverte), Santé et Communication, chacune éclairée à sa teinte.
 * Géométrie : ./world.ts. Tout est procédural (aucune ressource réseau hors le tirage de /public).
 */
import { MeshReflectorMaterial } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";
import * as THREE from "three";
import { Dust } from "@/components/three/Dust";
import { COLORS } from "@/components/three/palette";
import { SALLES } from "@/data/collection";
import { MOBILE_MAX } from "../layout";
import { archFrameGeometry, wallGeometry, type Opening } from "./geometry";
import { PortraitPrint } from "./PortraitPrint";
import { Spot } from "./Spot";
import { Vitrine } from "./Vitrine";
import { alcoveTexture, glowTexture, patinaTexture, plasterTextures, roomGlowTexture, shadowTexture } from "./textures";
import { COLORS_HALL, FAR_X, HALL } from "./world";

interface InteriorProps {
  tier: "high" | "low";
  reducedMotion: boolean;
}

const LEN = HALL.zDoor - HALL.zFar;
const X_OUT = HALL.halfW + HALL.thick;
const BAND = 0.11;
const FRAME_D = 0.05;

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
  const mobile = useThree((s) => s.size.width <= MOBILE_MAX);
  const high = tier === "high";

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
    };
  }, []);
  useEffect(
    () => () => {
      tex.plaster.map.dispose();
      tex.plaster.bump.dispose();
      [tex.patina, tex.glow, tex.shadow, tex.alcove, ...tex.rooms].forEach((t) => t.dispose());
    },
    [tex],
  );

  /* ── murs : colonnade ouest (1re travée pleine : le portrait), colonnade est, entrée, fond ── */
  const geo = useMemo(() => {
    const bays = (skipFirst: boolean): Opening[] =>
      Array.from({ length: HALL.bayCount }, (_, i) => ({ cx: (i + 0.5) * HALL.bay, w: HALL.openW, spring: HALL.spring })).filter((_, i) => !(skipFirst && i === 0));
    const west = bays(true);
    const east = bays(false);
    const door: Opening = { cx: 0, w: HALL.doorW, spring: HALL.doorH - HALL.doorW / 2 };
    const far: Opening[] = FAR_X.map((x) => ({ cx: x, w: HALL.farOpenW, spring: HALL.farSpring }));
    return {
      west,
      east,
      door,
      far,
      wallW: wallGeometry(0, LEN, HALL.wallH, HALL.thick, west),
      wallE: wallGeometry(0, LEN, HALL.wallH, HALL.thick, east),
      wallS: wallGeometry(-X_OUT, X_OUT, HALL.wallH, HALL.thick, [door]),
      wallF: wallGeometry(-X_OUT, X_OUT, HALL.wallH, HALL.thick, far),
      ringW: west.map((o) => archFrameGeometry(o, BAND, FRAME_D)),
      ringE: east.map((o) => archFrameGeometry(o, BAND, FRAME_D)),
      ringDoor: archFrameGeometry(door, BAND * 1.4, FRAME_D),
      ringFar: far.map((o) => archFrameGeometry(o, BAND * 1.3, FRAME_D)),
    };
  }, []);
  useEffect(
    () => () => {
      [geo.wallW, geo.wallE, geo.wallS, geo.wallF, geo.ringDoor, ...geo.ringW, ...geo.ringE, ...geo.ringFar].forEach((g) => g.dispose());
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
        <mesh geometry={geo.wallW}>{wall}</mesh>
        {geo.west.map((_, i) => (
          <mesh key={i} geometry={geo.ringW[i]} position={[0, 0, HALL.thick]}>
            {brass}
          </mesh>
        ))}
      </group>
      {/* ── mur est ── */}
      <group position={[HALL.halfW, 0, HALL.zDoor]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.wallE}>{wall}</mesh>
        {geo.east.map((_, i) => (
          <mesh key={i} geometry={geo.ringE[i]} position={[0, 0, -FRAME_D]}>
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

      {/* ── mur du fond : trois arches vers les salles ── */}
      <mesh geometry={geo.wallF} position={[0, 0, HALL.zFar - HALL.thick]}>
        {wall}
      </mesh>
      {geo.far.map((o, i) => (
        <group key={SALLES[i].slug}>
          <mesh geometry={geo.ringFar[i]} position={[0, 0, HALL.zFar]}>
            {brass}
          </mesh>
          {/* la salle, derrière l'ouverture : lumière à sa teinte */}
          <mesh position={[o.cx, 2.9, HALL.zFar - HALL.thick - 1.8]}>
            <planeGeometry args={[HALL.farBay + 0.4, 6]} />
            <meshBasicMaterial map={tex.rooms[i]} toneMapped={false} />
          </mesh>
          {/* flaque de lumière sur le sol du hall */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[o.cx, 0.02, HALL.zFar + 2.1]} renderOrder={2}>
            <planeGeometry args={[4.6, 5.2]} />
            <meshBasicMaterial map={tex.glow} color={SALLES[i].teinte} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Énergie : porte verte entrouverte, vantail vers l'intérieur de la salle */}
      <DoorLeaf hinge={[FAR_X[0] - HALL.farOpenW / 2, 0, HALL.zFar - 0.1]} w={HALL.farOpenW / 2 + 0.05} h={2.9} angle={1.05} dir={1} map={tex.patina} />

      {/* ── pièces exposées ── */}
      <Suspense fallback={null}>
        <PortraitPrint mobile={mobile} />
      </Suspense>
      <Vitrine shadow={tex.shadow} />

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
