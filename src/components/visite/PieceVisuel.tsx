"use client";

/**
 * Visuel d'une étape : la pièce du musée en 3D (modèle du registre sur son socle de galerie, sous un projecteur chaud),
 * orbite bornée, plus des commandes DOM (tourner, rapprocher, éloigner, réinitialiser) qui agissent réellement sur la caméra.
 * La scène est celle de la fiche d'une pièce (`ViewerScene`, agent « pièce ») : même socle, même éclairage, mêmes bornes.
 * Sans modèle (pièce absente du registre) : son dessin (`PieceThumb`), mêmes informations.
 * Importé dynamiquement (ssr:false) depuis Panel : three n'est téléchargé qu'avec la 3D.
 */
import { useCallback, useEffect, useRef, useState, type MutableRefObject, type WheelEvent } from "react";
import { getExhibit } from "@/components/exhibits/registry";
import ViewerScene, { VIEWER_FOV, type ViewerApi } from "@/components/piece/ViewerScene";
import SceneCanvas from "@/components/three/SceneCanvas";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { getPiece } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import styles from "./Panel.module.css";

const CAMERA = { fov: VIEWER_FOV, near: 0.01, far: 80, position: [2.2, 2.0, 2.6] as [number, number, number] };
/** Pas d'un clic sur « Tourner » (degrés). */
const PAS = 35;
/** La pièce tourne seule quelques secondes (pour montrer qu'elle est en 3D), puis s'arrête : pas de mouvement qui dure. */
const ROTATION_SEULE_MS = 6000;

function MoinsLoupe() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M8 11h6" />
    </svg>
  );
}

/** Commandes DOM de la pièce 3D (doublent le glisser-pincer) : chacune agit réellement sur la caméra. */
function Commandes({ apiRef }: { apiRef: MutableRefObject<ViewerApi | null> }) {
  return (
    <div className={styles.vue} role="group" aria-label="Commandes de la pièce 3D">
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.turn(-PAS)} aria-label="Tourner la pièce vers la gauche" title="Tourner vers la gauche">
        <span className={styles.flip}>
          <Icon name="rotate" size={20} />
        </span>
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.turn(PAS)} aria-label="Tourner la pièce vers la droite" title="Tourner vers la droite">
        <Icon name="rotate" size={20} />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.zoom(1.28)} aria-label="Rapprocher la pièce" title="Rapprocher">
        <Icon name="zoom-in" size={20} />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.zoom(1 / 1.28)} aria-label="Éloigner la pièce" title="Éloigner">
        <MoinsLoupe />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.reset()} aria-label="Réinitialiser la vue" title="Réinitialiser la vue">
        <Icon name="compass" size={20} />
      </button>
    </div>
  );
}

export default function PieceVisuel({ slug }: { slug: string }) {
  const { reducedMotion, tier } = useQuality();
  const meta = getExhibit(slug);
  const piece = getPiece(slug);
  const apiRef = useRef<ViewerApi | null>(null);
  const [pret, setPret] = useState(false);
  const [auto, setAuto] = useState(true);
  const [tactile, setTactile] = useState(false);

  useEffect(() => {
    setTactile(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Rotation seule : quelques secondes, jamais sous « réduire les animations », arrêtée au premier geste.
  useEffect(() => {
    if (reducedMotion) {
      setAuto(false);
      return;
    }
    const t = window.setTimeout(() => setAuto(false), ROTATION_SEULE_MS);
    return () => window.clearTimeout(t);
  }, [reducedMotion]);
  const surGeste = useCallback(() => setAuto(false), []);

  // À la souris, la molette fait défiler le panneau ; Ctrl/⌘ + molette (ou pincement du pavé tactile) zoome.
  const surMolette = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      if (!tactile) apiRef.current?.allowWheelZoom(e.ctrlKey || e.metaKey);
    },
    [tactile],
  );

  const titre = piece?.titre ?? slug;
  if (!meta) return <PieceThumb slug={slug} className={styles.poster} alt={`Dessin de la pièce : ${titre}`} />;

  return (
    <div className={styles.piece3d} onWheelCapture={surMolette}>
      <SceneCanvas
        className={styles.scene}
        poster={<PieceThumb slug={slug} className={styles.poster} />}
        label={`Modèle 3D de la pièce : ${titre}.`}
        shadows={tier === "high"}
        camera={CAMERA}
        onReady={() => setPret(true)}
      >
        <ViewerScene meta={meta} apiRef={apiRef} autoRotate={auto} reducedMotion={reducedMotion} tier={tier} onInteract={surGeste} />
      </SceneCanvas>
      {pret && <Commandes apiRef={apiRef} />}
    </div>
  );
}
