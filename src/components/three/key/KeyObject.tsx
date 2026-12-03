"use client";

/**
 * La clé reconstituée d'après la photographie : laiton usé (corps + rainure), porte-clés d'ivoire fendillé,
 * anneau d'acier à deux spires qui traverse les DEUX trous. Taille réelle (clé ≈ 7 cm, 1 unité = 1 m).
 *
 * Repère : ORIGINE = centre de l'emprise au sol, l'objet repose à plat sur Y = 0 (le dessus du socle).
 * Retournement : `side="verso"` fait pivoter la clé et le porte-clés de 180° (animé, instantané si `animate` est faux) ;
 * l'anneau retombe dans sa pose symétrique. Le verso n'est PAS visible sur la photo : il est restitué par symétrie.
 */
import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ExhibitProps } from "@/components/exhibits/types";
import { FY, MM_PER_PX, SIL } from "./data";
import { buildLiftTable, easeInOutCubic, liftAt, PIVOT_Y, poseRing, ringSettle } from "./flip";
import { getKeyParts, makeRingInstance } from "./geometry";
import { makeShadowDecal } from "./shadow";
import { useKeyTextures, type KeyTextures } from "./textures";

export type KeySide = "recto" | "verso";

export interface KeyObjectProps extends ExhibitProps {
  side?: KeySide;
  /** Faux : le retournement est instantané (réduction des animations). */
  animate?: boolean;
  /** Ombre de contact peinte sous l'objet (défaut : oui). */
  shadow?: boolean;
  /** Durée du retournement, en secondes. */
  flipDuration?: number;
  onFlipStart?: () => void;
  onFlipEnd?: (side: KeySide) => void;
}

/** Direction du brossage (le long de la tige) dans le repère des UV ; l'anisotropie est perpendiculaire au brossage. */
const BRUSH = Math.atan2(-(SIL.key.axis.dir[1] * MM_PER_PX) / FY, SIL.key.axis.dir[0] * MM_PER_PX);
const BRASS_ANISOTROPY_ROTATION = BRUSH + Math.PI / 2;

export function createBrassMaterial(tex: KeyTextures | null) {
  const m = new THREE.MeshPhysicalMaterial({
    color: tex ? "#ffffff" : "#9c7f43",
    metalness: 1,
    roughness: tex ? 1 : 0.42,
    anisotropy: 0.45,
    anisotropyRotation: BRASS_ANISOTROPY_ROTATION,
  });
  if (tex) {
    m.map = tex.brass.map;
    m.normalMap = tex.brass.normal;
    m.normalScale.set(1, 1);
    m.aoMap = m.roughnessMap = m.metalnessMap = tex.brass.orm;
  }
  return m;
}

export function createIvoryMaterial(tex: KeyTextures | null) {
  const m = new THREE.MeshPhysicalMaterial({
    color: tex ? "#ffffff" : "#d9ceb0",
    metalness: 0,
    roughness: tex ? 1 : 0.55,
    sheen: 0.55,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color("#fff0d2"),
    specularIntensity: 0.7,
  });
  if (tex) {
    m.map = tex.ivory.map;
    m.normalMap = tex.ivory.normal;
    m.normalScale.set(1, 1);
    m.aoMap = m.roughnessMap = tex.ivory.orm;
  }
  return m;
}

export function createSteelMaterial() {
  return new THREE.MeshStandardMaterial({ color: "#c7cacf", metalness: 1, roughness: 0.3 });
}

export default function KeyObject({ side = "recto", animate = true, shadow = true, flipDuration = 1.05, onFlipStart, onFlipEnd }: KeyObjectProps) {
  const parts = useMemo(() => getKeyParts(), []);
  const ring = useMemo(() => makeRingInstance(parts), [parts]);
  const lift = useMemo(() => buildLiftTable(parts), [parts]);
  const tex = useKeyTextures();

  const brass = useMemo(() => createBrassMaterial(tex), [tex]);
  const ivory = useMemo(() => createIvoryMaterial(tex), [tex]);
  const steel = useMemo(() => createSteelMaterial(), []);
  const decal = useMemo(() => (shadow && typeof document !== "undefined" ? makeShadowDecal(parts) : null), [parts, shadow]);
  const decalMaterial = useMemo(
    () =>
      decal
        ? new THREE.MeshBasicMaterial({
            map: decal.recto,
            transparent: true,
            opacity: 0.85,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            toneMapped: false,
          })
        : null,
    [decal],
  );
  useEffect(() => () => brass.dispose(), [brass]);
  useEffect(() => () => ivory.dispose(), [ivory]);
  useEffect(() => () => steel.dispose(), [steel]);
  useEffect(() => () => ring.geometry.dispose(), [ring]);
  useEffect(
    () => () => {
      decalMaterial?.dispose();
      decal?.dispose();
    },
    [decal, decalMaterial],
  );

  const assembly = useRef<THREE.Group>(null);
  const ringMesh = useRef<THREE.Mesh>(null);
  const anim = useRef({ p: side === "verso" ? 1 : 0, target: side === "verso" ? 1 : 0, moving: false });
  const callbacks = useRef({ onFlipStart, onFlipEnd });
  useEffect(() => {
    callbacks.current = { onFlipStart, onFlipEnd };
  });

  /** Pose complète pour la progression p ∈ [0, 1]. */
  const apply = useCallback(
    (p: number) => {
      const e = easeInOutCubic(p);
      const l = liftAt(lift, e);
      const g = assembly.current;
      if (g) {
        g.position.y = PIVOT_Y + l;
        g.rotation.x = Math.PI * e;
      }
      const pos = ring.position.array as Float32Array;
      poseRing(pos, parts, e, l);
      ring.position.needsUpdate = true;
      ring.geometry.computeVertexNormals();
      const wantVerso = ringSettle(e) > 0.5;
      if (ring.geometry.index !== (wantVerso ? ring.indexVerso : ring.indexRecto)) ring.geometry.setIndex(wantVerso ? ring.indexVerso : ring.indexRecto);
      ring.geometry.computeBoundingSphere();
      if (decalMaterial && decal) {
        const verso = e > 0.5;
        if (decalMaterial.map !== (verso ? decal.verso : decal.recto)) {
          decalMaterial.map = verso ? decal.verso : decal.recto;
          decalMaterial.needsUpdate = true;
        }
        decalMaterial.opacity = 0.85 * (1 - 0.92 * Math.sin(Math.PI * e));
      }
    },
    [decal, decalMaterial, lift, parts, ring],
  );

  useLayoutEffect(() => {
    apply(anim.current.p);
  }, [apply, tex]);

  useEffect(() => {
    const a = anim.current;
    const target = side === "verso" ? 1 : 0;
    if (a.target === target) return;
    a.target = target;
    if (!animate) {
      a.p = target;
      a.moving = false;
      apply(target);
      callbacks.current.onFlipEnd?.(side);
    } else {
      a.moving = true;
      callbacks.current.onFlipStart?.();
    }
  }, [side, animate, apply]);

  useFrame((_, dt) => {
    const a = anim.current;
    if (!a.moving) return;
    const step = Math.min(dt, 0.05) / Math.max(0.05, flipDuration);
    a.p = a.target > a.p ? Math.min(a.target, a.p + step) : Math.max(a.target, a.p - step);
    apply(a.p);
    if (a.p === a.target) {
      a.moving = false;
      callbacks.current.onFlipEnd?.(a.target === 1 ? "verso" : "recto");
    }
  });

  return (
    <group>
      {decal && decalMaterial && (
        <mesh material={decalMaterial} position={[decal.cx, 0.00004, decal.cz]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} dispose={null}>
          <planeGeometry args={[decal.width, decal.depth]} />
        </mesh>
      )}
      <group ref={assembly} position={[0, PIVOT_Y, 0]}>
        <group position={[0, -PIVOT_Y, 0]}>
          <mesh geometry={parts.key} material={brass} castShadow receiveShadow dispose={null} />
          <mesh geometry={parts.tag} material={ivory} castShadow receiveShadow dispose={null} />
        </group>
      </group>
      <mesh ref={ringMesh} geometry={ring.geometry} material={steel} castShadow receiveShadow dispose={null} frustumCulled={false} />
    </group>
  );
}
