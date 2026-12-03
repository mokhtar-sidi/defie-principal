"use client";

/**
 * Contenu 3D du plan (enfant de <SceneCanvas>) : maquette au trait, caméra orbitale bornée avec auto-rotation lente,
 * étiquettes DOM ancrées sur chaque lieu. La page pilote la scène par `ref` (vol de caméra, retour à la vue d'ensemble).
 */
import { useThree } from "@react-three/fiber";
import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { CameraRig, type CameraRigHandle } from "@/components/three/CameraRig";
import { ModelLabel } from "@/components/three/ModelLabel";
import { MuseumBuilding } from "@/components/three/MuseumBuilding";
import { LIEUX, ORDRE_LIEUX, POSES, fitPoseToAspect, type CameraPose, type LieuSlug } from "@/components/three/museumLayout";
import { SALLES, type SalleSlug } from "@/data/collection";

export interface PlanSceneHandle {
  /** Vole vers une pose ; se résout à l'arrivée (tout de suite si l'utilisateur réduit les animations). */
  fly: (pose: CameraPose, duration?: number) => Promise<void>;
  /** Revient à la vue d'ensemble. */
  reset: () => Promise<void>;
}

interface Props {
  labels: RefObject<HTMLDivElement | null>;
  hover: LieuSlug | null;
  /** Lieu sélectionné ou en cours d'entrée (surbrillance forte). */
  active: LieuSlug | null;
  /** Opacité de la coque (curseur « Transparence des murs »). */
  shell: number;
  /** false pendant un vol : plus de survol ni de clic. */
  interactive: boolean;
  autoRotate: boolean;
  onHover: (slug: LieuSlug | null) => void;
  onSelect: (slug: LieuSlug) => void;
}

/** Texte de l'étiquette de chaque lieu : le nom court de la salle, puis le hall (chronologie) et l'entrée (visite guidée). */
const TEXTE: Record<LieuSlug, ReactNode> = {
  ...(Object.fromEntries(SALLES.map((s) => [s.slug, s.nom])) as Record<SalleSlug, ReactNode>),
  hall: "Hall · chronologie",
  entree: "Entrée · visite guidée",
};
const EST_SALLE = new Set<LieuSlug>(SALLES.map((s) => s.slug));

/** Vue d'ensemble : plus haute quand l'écran est carré ou en portrait (la maquette remplit mieux la zone). */
const ENSEMBLE_HAUTE: CameraPose = { position: [14, 42, 28], cible: [0, 0.6, 1], fov: 38 };
const ensemblePour = (aspect: number): CameraPose => fitPoseToAspect(aspect < 1.2 ? ENSEMBLE_HAUTE : POSES.ensemble, aspect);

export const PlanScene = forwardRef<PlanSceneHandle, Props>(function PlanScene({ labels, hover, active, shell, interactive, autoRotate, onHover, onSelect }, ref) {
  const size = useThree((s) => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const rig = useRef<CameraRigHandle>(null);
  const compact = size.width < 560; // petit écran : les quatre étiquettes de salle seulement, rapprochées de la maquette
  // pose d'ensemble choisie une fois selon la forme de l'écran (portrait : on recule)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => {
    const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("pose") : null; // DEBUG-POSE
    const dbg = q ? (POSES as Record<string, CameraPose>)[q] : undefined; // DEBUG-POSE
    return dbg ?? ensemblePour(aspect);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fly: (pose, duration = 1.4) => rig.current?.flyTo(pose, { duration }) ?? Promise.resolve(),
      reset: () => rig.current?.flyTo(ensemblePour(aspect), { duration: 1.2 }) ?? Promise.resolve(),
    }),
    [aspect],
  );

  return (
    <>
      <CameraRig ref={rig} initial={initial} autoRotate={autoRotate} limits={{ maxDistance: aspect < 1 ? 106 : 72 }} />
      <MuseumBuilding shellOpacity={shell} hovered={hover} active={active} onHover={interactive ? onHover : undefined} onSelect={interactive ? onSelect : undefined} />
      {ORDRE_LIEUX.filter((slug) => !compact || EST_SALLE.has(slug)).map((slug) => (
        <ModelLabel
          key={slug}
          portal={labels}
          position={LIEUX[slug].ancre}
          offset={compact ? [LIEUX[slug].decalage[0] * 0.5, LIEUX[slug].decalage[1] * 0.5] : LIEUX[slug].decalage}
          fade={[64, 130]}
          hovered={hover === slug}
          active={active === slug}
          onHover={interactive ? (over) => onHover(over ? slug : null) : undefined}
          onSelect={interactive ? () => onSelect(slug) : undefined}
        >
          {TEXTE[slug]}
        </ModelLabel>
      ))}
    </>
  );
});
