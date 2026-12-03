"use client";

/**
 * Un poste de la salle : socle (rond, ou carré sous vitrine), pièce à sa taille de maquette,
 * plaque de laiton gravée, projecteur chaud + faisceau, ombre de contact, zone cliquable.
 *  - `selected` : anneau vert vif sur le socle (seule exception à la règle d'or du vert vif)
 *  - `hover`    : projecteur renforcé + liseré de laiton (jamais de vert vif)
 *  - `out`      : hors filtre → pièce et socle atténués (couleurs assombries, projecteur éteint)
 */
import { ContactShadows, useCursor } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { COLORS } from "@/components/three/palette";
import { Plinth } from "@/components/three/Plinth";
import { SpotCone } from "@/components/three/SpotCone";
import type { ExhibitMeta } from "@/components/exhibits/types";
import type { Piece } from "@/data/collection";
import type { SlotLayout } from "./layout";
import { PLATE_FONT_LOADS, drawPlate } from "./textures";
import { Vitrine } from "./Vitrine";

export type SlotState = "selected" | "hover" | "idle" | "out";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = THREE.MathUtils.damp;

/* ─────────── plaque de laiton ─────────── */

const PLATE_PX_H = 128;

function Plate({ slot, titre, annee }: { slot: SlotLayout; titre: string; annee: string }) {
  const dims = useMemo(() => {
    const hanging = slot.display === "hanging";
    const h = hanging ? 0.066 : clamp(slot.plinthH * 0.115, 0.075, 0.1);
    const w = slot.display === "vitrine" ? Math.min(slot.plinthR * 1.7, 0.56) : Math.min(slot.plinthR * 1.6, 0.92);
    const y = hanging ? 0.092 : slot.plinthH * 0.42;
    // le fût du socle se resserre légèrement vers le haut (rayon × 1,04 en bas)
    const rPlate = slot.plinthR * (1.04 - 0.04 * (y / slot.plinthH)) + 0.004;
    return { w, h, y, rPlate };
  }, [slot]);

  const { canvas, texture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round((dims.w / dims.h) * PLATE_PX_H);
    canvas.height = PLATE_PX_H;
    drawPlate(canvas, titre, annee);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, texture };
  }, [dims, titre, annee]);

  // les polices peuvent arriver après le premier dessin : on redessine quand elles sont prêtes
  useEffect(() => {
    let cancelled = false;
    Promise.all(PLATE_FONT_LOADS.map((f) => document.fonts.load(f, titre + annee)))
      .then(() => {
        if (cancelled) return;
        drawPlate(canvas, titre, annee);
        texture.needsUpdate = true;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canvas, texture, titre, annee]);
  useEffect(() => () => texture.dispose(), [texture]);

  const geometry = useMemo(() => {
    if (!slot.round) return new THREE.PlaneGeometry(dims.w, dims.h);
    const arc = dims.w / dims.rPlate;
    return new THREE.CylinderGeometry(dims.rPlate, dims.rPlate, dims.h, 40, 1, true, -arc / 2, arc);
  }, [slot.round, dims]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const z = slot.round ? 0 : slot.plinthR + 0.0045;
  return (
    <mesh geometry={geometry} position={[0, dims.y, z]}>
      <meshStandardMaterial map={texture} metalness={0.85} roughness={0.4} />
    </mesh>
  );
}

/* ─────────── atténuation des matériaux (pièces hors filtre) ─────────── */

interface DimEntry {
  mat: THREE.Material & { color?: THREE.Color; emissiveIntensity?: number };
  c0: THREE.Color | null;
  e0: number;
}

function collectMaterials(root: THREE.Object3D): DimEntry[] {
  const seen = new Set<string>();
  const out: DimEntry[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const list = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of list) {
      if (!mat || seen.has(mat.uuid)) continue;
      seen.add(mat.uuid);
      const any = mat as THREE.Material & { isMeshBasicMaterial?: boolean; isShaderMaterial?: boolean; color?: THREE.Color; emissiveIntensity?: number };
      if (any.isMeshBasicMaterial || any.isShaderMaterial || !any.color) continue;
      const stored = mat.userData as { __c0?: THREE.Color; __e0?: number };
      if (!stored.__c0) {
        stored.__c0 = any.color.clone();
        stored.__e0 = any.emissiveIntensity ?? 1;
      }
      out.push({ mat: any, c0: stored.__c0, e0: stored.__e0 ?? 1 });
    }
  });
  return out;
}

/** Assombrit en douceur tous les matériaux d'un groupe (facteur 1 = normal). */
function useDimming(root: RefObject<THREE.Group | null>, target: number, instant: boolean) {
  const cur = useRef(1);
  const entries = useRef<DimEntry[] | null>(null);
  const lastTarget = useRef(target);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    if (!entries.current || lastTarget.current !== target) {
      entries.current = collectMaterials(g);
      lastTarget.current = target;
      cur.current = entries.current.length ? cur.current : target;
    }
    if (Math.abs(cur.current - target) < 0.002 && cur.current === target) return;
    const next = instant ? target : damp(cur.current, target, 6, Math.min(dt, 0.25));
    cur.current = Math.abs(next - target) < 0.004 ? target : next;
    for (const e of entries.current) {
      if (e.mat.color && e.c0) e.mat.color.copy(e.c0).multiplyScalar(cur.current);
      if (e.mat.emissiveIntensity !== undefined) e.mat.emissiveIntensity = e.e0 * cur.current;
    }
  });
}

/* ─────────── orientation d'un objet plat sous vitrine ─────────── */

/** Tourne un objet allongé pour que sa longueur soit perpendiculaire à la ligne de visée (lisible de face). */
function useFlatOrientation(ref: RefObject<THREE.Group | null>, enabled: boolean, slug: string) {
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g || !enabled) return;
    g.rotation.y = 0;
    g.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    const rel = new THREE.Matrix4();
    const tmp = new THREE.Box3();
    const box = new THREE.Box3();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (!m.geometry.boundingBox) return;
      rel.multiplyMatrices(inv, m.matrixWorld);
      tmp.copy(m.geometry.boundingBox).applyMatrix4(rel);
      box.union(tmp);
    });
    if (box.isEmpty()) return;
    const sx = box.max.x - box.min.x;
    const sz = box.max.z - box.min.z;
    if (sz > sx * 1.15) g.rotation.y = Math.PI / 2;
  }, [ref, enabled, slug]);
}

/**
 * Plateau de pierre posé 1,6 mm au-dessus du fût : le liseré de laiton du kit `Plinth` a son dessus coplanaire
 * avec celui du fût, ce qui produit un moiré en rayons (z-fighting) vu en plongée. Ce plateau le recouvre.
 */
function PlinthTop({ round, radius }: { round: boolean; radius: number }) {
  return (
    <mesh position={[0, 0.0016, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      {round ? <circleGeometry args={[radius * 1.004, 72]} /> : <planeGeometry args={[radius * 2.004, radius * 2.004]} />}
      <meshStandardMaterial color="#262632" roughness={0.3} metalness={0.3} envMapIntensity={1.3} />
    </mesh>
  );
}

/* ─────────── le poste ─────────── */

interface SlotProps {
  slot: SlotLayout;
  meta: ExhibitMeta;
  piece: Piece;
  state: SlotState;
  reducedMotion: boolean;
  tier: "high" | "low";
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
}

const SPOT_BASE = 82;
const SPOT_BY_STATE: Record<SlotState, number> = { selected: 1.35, hover: 1.2, idle: 0.78, out: 0.1 };
const CONE_BASE = 0.3;
const DIM_BY_STATE: Record<SlotState, number> = { selected: 1, hover: 1, idle: 0.93, out: 0.3 };

function ExhibitSlotImpl({ slot, meta, piece, state, reducedMotion, tier, onSelect, onHover }: SlotProps) {
  const rootRef = useRef<THREE.Group>(null);
  const contentRef = useRef<THREE.Group>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const coneRef = useRef<THREE.Group>(null);
  const [over, setOver] = useState(false);
  useCursor(over && state !== "out", "pointer", "auto");

  const Exhibit = meta.Component;
  const vitrine = slot.display === "vitrine" && slot.glass;
  const hanging = slot.display === "hanging";

  useFlatOrientation(contentRef, Boolean(vitrine), slot.slug);
  useDimming(rootRef, DIM_BY_STATE[state], reducedMotion);

  /* projecteur : au-dessus et un peu en avant de la pièce, braqué sur elle */
  const light = useMemo(() => {
    const k = slot.display === "vitrine" ? 0.5 : 0.68;
    const pos = new THREE.Vector3(slot.x * k, slot.display === "vitrine" ? 3.7 : 4.7, slot.z * k);
    const aim = new THREE.Vector3(slot.x, Math.max(slot.topY - 0.2, 0.3), slot.z);
    const target = new THREE.Object3D();
    target.position.copy(aim);
    const dir = aim.clone().sub(pos);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    const half = slot.display === "vitrine" ? 0.17 : 0.2;
    return {
      pos: [pos.x, pos.y, pos.z] as [number, number, number],
      target,
      coneRot: [e.x, e.y, e.z] as [number, number, number],
      len,
      coneR: len * Math.tan(half),
    };
  }, [slot]);

  useFrame((_, dt) => {
    const spot = spotRef.current;
    const goal = SPOT_BASE * SPOT_BY_STATE[state];
    if (spot) spot.intensity = reducedMotion ? goal : damp(spot.intensity, goal, 6, Math.min(dt, 0.25));
    const mesh = coneRef.current?.children[0] as THREE.Mesh | undefined;
    const mat = mesh?.material as THREE.ShaderMaterial | undefined;
    if (mat?.uniforms?.uOpacity) {
      const g = (SPOT_BY_STATE[state] / 1.35) * CONE_BASE;
      mat.uniforms.uOpacity.value = reducedMotion ? g : damp(mat.uniforms.uOpacity.value, g, 6, Math.min(dt, 0.25));
    }
  });

  /* zone cliquable invisible : socle + pièce (un clic ne compte que s'il n'a pas suivi un glissement) */
  const hitR = Math.max(slot.plinthR * 1.15, 0.3);
  const hitH = slot.topY + 0.15;

  const shadowFar = vitrine ? 0.1 : hanging ? slot.hangY + slot.objH + 0.1 : slot.objH + 0.2;
  const shadowScale = vitrine ? 0.7 : Math.max(0.9, slot.plinthR * 2.8);

  return (
    <>
      <group ref={rootRef} position={[slot.x, 0, slot.z]} rotation={[0, slot.rotY, 0]}>
        <Plinth
          radius={slot.plinthR}
          height={slot.plinthH}
          round={slot.round}
          plate={false}
          selected={state === "selected"}
        >
          <PlinthTop round={slot.round} radius={slot.plinthR} />
          {vitrine && slot.glass ? (
            <Vitrine w={slot.glass.w} d={slot.glass.d} h={slot.glass.h}>
              <group ref={contentRef}>
                <Exhibit />
              </group>
            </Vitrine>
          ) : hanging ? (
            <group position={[0, slot.hangY, 0]}>
              <group ref={contentRef} rotation={[0, slot.yaw, 0]}>
                <Exhibit />
              </group>
              {/* deux câbles d'acier tendus vers le plafond */}
              {[-0.32, 0.32].map((dx) => (
                <group key={dx}>
                  <mesh position={[dx, slot.objH + 2.7, 0]}>
                    <cylinderGeometry args={[0.0028, 0.0028, 5.4, 6]} />
                    <meshStandardMaterial color="#aeb4ba" metalness={1} roughness={0.32} />
                  </mesh>
                  <mesh position={[dx, slot.objH * 0.5, 0]}>
                    <cylinderGeometry args={[0.011, 0.011, slot.objH * 0.9, 10]} />
                    <meshStandardMaterial color={COLORS.brass300} metalness={1} roughness={0.3} />
                  </mesh>
                </group>
              ))}
            </group>
          ) : (
            <group ref={contentRef} rotation={[0, slot.yaw, 0]}>
              <Exhibit />
            </group>
          )}

          <ContactShadows position={[0, 0.004, 0]} opacity={0.6} scale={shadowScale} blur={2.2} far={shadowFar} resolution={256} frames={1} color="#000000" />

          {/* survol : fin liseré de laiton (le vert vif est réservé à la sélection) */}
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={state === "hover"}>
            <torusGeometry args={[slot.plinthR * 0.9, 0.006, 8, 72]} />
            <meshBasicMaterial color={COLORS.brass200} toneMapped={false} />
          </mesh>
        </Plinth>

        <Plate slot={slot} titre={piece.titreCourt} annee={String(piece.annee)} />

        <mesh
          position={[0, hitH / 2, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setOver(true);
            onHover(slot.index);
          }}
          onPointerOut={() => {
            setOver(false);
            onHover(null);
          }}
          onClick={(e) => {
            if (e.delta > 6) return; // précédé d'un glissement : on ignore
            e.stopPropagation();
            onSelect(slot.index);
          }}
        >
          <cylinderGeometry args={[hitR, hitR, hitH, 20]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* projecteur chaud + faisceau (coordonnées monde) */}
      <primitive object={light.target} />
      <spotLight ref={spotRef} position={light.pos} target={light.target} angle={0.34} penumbra={1} decay={2} color="#ffe2b0" intensity={0} />
      <group ref={coneRef}>
        <SpotCone position={light.pos} rotation={light.coneRot} height={light.len} radius={light.coneR} opacity={tier === "low" ? CONE_BASE * 0.8 : CONE_BASE} color="#ffe2b0" />
      </group>
    </>
  );
}

export const ExhibitSlot = memo(ExhibitSlotImpl);
