"use client";

/**
 * Contenu 3D de la salle : rotonde en arcs de pierre sable, sol poli, pièces en anneau autour du visiteur
 * sur leurs socles, 3 projecteurs mobiles + faisceaux, poussière. Fond et brume de nuit.
 * Montée dans un <SceneCanvas> (jamais côté serveur).
 */
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { Dust } from "@/components/three/Dust";
import { GalleryEnvironment } from "@/components/three/GalleryEnvironment";
import { GalleryFloor } from "@/components/three/GalleryFloor";
import { COLORS } from "@/components/three/palette";
import type { ExhibitMeta } from "@/components/exhibits/types";
import type { Piece, Salle } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import { ExhibitSlot, type SlotState } from "./ExhibitSlot";
import type { SlotLayout } from "./layout";
import { LightPool } from "./LightPool";
import { LookRig, type Aim } from "./LookRig";
import { RoomWall } from "./RoomWall";

export interface SceneItem {
  piece: Piece;
  meta: ExhibitMeta;
}

interface Props {
  salle: Salle;
  items: SceneItem[];
  slots: SlotLayout[];
  selected: number;
  hovered: number | null;
  shown: boolean[];
  aim: Aim;
  composeX: number;
  labelRefs: MutableRefObject<(HTMLElement | null)[]>;
  doorLabelRef: MutableRefObject<HTMLElement | null>;
  exiting: boolean;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  onDragStart: () => void;
}

/** Deux filets de laiton incrustés dans le sol, comme dans une rotonde de musée. */
function FloorRings() {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
      {[4.75, 5.55].map((r) => (
        <mesh key={r}>
          <ringGeometry args={[r - 0.014, r + 0.014, 160]} />
          <meshStandardMaterial color={COLORS.brass400} metalness={1} roughness={0.38} />
        </mesh>
      ))}
    </group>
  );
}

export default function SalleScene({
  salle,
  items,
  slots,
  selected,
  hovered,
  shown,
  aim,
  composeX,
  labelRefs,
  doorLabelRef,
  exiting,
  onSelect,
  onHover,
  onDragStart,
}: Props) {
  const { tier, reducedMotion } = useQuality();
  const litRef = useRef(new Float32Array(items.length));
  // un projecteur doux sur la porte de sortie, derrière le visiteur (sinon elle se perd dans la nuit)
  const doorTarget = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(0, 1.9, 6.3);
    return t;
  }, []);
  return (
    <>
      <color attach="background" args={["#0b0b0f"]} />
      <fog attach="fog" args={["#0b0b0f", 9, 21]} />
      <GalleryEnvironment intensity={0.34} />
      <ambientLight intensity={0.05} color="#ffe9c8" />

      <RoomWall teinte={salle.teinte} icone={salle.icone} numero={salle.numero} />
      {tier !== "low" && (
        <>
          <primitive object={doorTarget} />
          <spotLight position={[0, 5, 3.1]} target={doorTarget} angle={0.5} penumbra={1} decay={2} intensity={48} color="#ffdcae" />
        </>
      )}
      <GalleryFloor size={46} color="#18171d" />
      <FloorRings />

      {items.map(({ piece, meta }, i) => {
        const state: SlotState = !shown[i] ? "out" : i === selected ? "selected" : i === hovered ? "hover" : "idle";
        return (
          <ExhibitSlot
            key={piece.slug}
            slot={slots[i]}
            meta={meta}
            piece={piece}
            state={state}
            reducedMotion={reducedMotion}
            tier={tier}
            litRef={litRef}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}

      <LightPool slots={slots} shown={shown} selected={selected} hovered={hovered} litRef={litRef} reducedMotion={reducedMotion} />

      <Dust count={tier === "low" ? 90 : 260} size={[11, 5, 11]} position={[0, 2.5, 0]} speed={reducedMotion ? 0 : 1} />

      <LookRig
        slots={slots}
        aim={aim}
        reducedMotion={reducedMotion}
        composeX={composeX}
        labelRefs={labelRefs}
        doorLabelRef={doorLabelRef}
        shown={shown}
        exiting={exiting}
        onDragStart={onDragStart}
      />
    </>
  );
}
