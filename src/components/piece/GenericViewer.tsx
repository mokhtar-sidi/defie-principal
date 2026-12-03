"use client";

/**
 * Visualiseur d'une pièce (les 50 pièces du musée) : modèle 3D du registre sur un socle rond,
 * orbite bornée, commandes DOM (rotation, rotation automatique, réinitialisation, clavier).
 * Sans 3D (mode léger, WebGL absent, erreur) : le dessin de la pièce suffit — mêmes informations, mêmes actions dans le cartel.
 *
 * API (aussi utilisable par la visite guidée) : <GenericViewer slug={piece.slug} className? compact? />
 *  - il remplit son parent (width/height 100 %) ;
 *  - `compact` : version encastrée (panneau de la visite) — commandes réduites à des icônes, pas de texte d'aide.
 * Import différé conseillé : dynamic(() => import("@/components/piece/GenericViewer"), { ssr: false }).
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type WheelEvent } from "react";
import SceneCanvas from "@/components/three/SceneCanvas";
import { getExhibit } from "@/components/exhibits/registry";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { getPiece } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import { descriptionDessin, descriptionPiece } from "./descriptions";
import ViewerScene, { VIEWER_FOV, type ViewerApi } from "./ViewerScene";
import styles from "./GenericViewer.module.css";

const CAMERA = { fov: VIEWER_FOV, near: 0.01, far: 80, position: [2.2, 2.0, 2.6] as [number, number, number] };
/** Pas d'un clic sur « Tourner » (degrés). */
const STEP = 30;

function ResetIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

export default function GenericViewer({ slug, className, compact = false }: { slug: string; className?: string; compact?: boolean }) {
  const piece = getPiece(slug);
  const meta = getExhibit(slug);
  const { ready, use3D, webgl, reducedMotion, tier } = useQuality();
  const apiRef = useRef<ViewerApi | null>(null);
  // Expérience de référence : rotation très lente tant que le visiteur n'y touche pas (désactivable, jamais sous « réduire les animations »)
  const [auto, setAuto] = useState(true);
  const [engaged, setEngaged] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [message, setMessage] = useState("");
  const descId = useId();

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // « Réduire les animations » : pas de rotation automatique
  useEffect(() => {
    if (reducedMotion) setAuto(false);
  }, [reducedMotion]);

  // Dès que l'on touche à la pièce (glisser, clavier, boutons), la rotation automatique s'arrête
  const onInteract = useCallback(() => {
    setEngaged(true);
    setAuto(false);
  }, []);

  const reset = useCallback(() => {
    apiRef.current?.reset();
    setAuto(false);
    setMessage("Vue réinitialisée.");
  }, []);

  const toggleAuto = useCallback(() => {
    const next = !auto;
    setAuto(next);
    setMessage(next ? "Rotation automatique activée." : "Rotation automatique désactivée.");
    setEngaged(true);
  }, [auto]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      const api = apiRef.current;
      if (!api) return;
      switch (e.key) {
        case "ArrowLeft":
          api.turn(-STEP / 2);
          break;
        case "ArrowRight":
          api.turn(STEP / 2);
          break;
        case "ArrowUp":
          api.tilt(8);
          break;
        case "ArrowDown":
          api.tilt(-8);
          break;
        case "+":
        case "=":
          api.zoom(1.2);
          break;
        case "-":
        case "_":
          api.zoom(1 / 1.2);
          break;
        case "Home":
        case "0":
          reset();
          break;
        default:
          return;
      }
      e.preventDefault();
    },
    [reset],
  );

  // À la souris, la molette fait défiler la page ; Ctrl/⌘ + molette (ou pincement du pavé tactile) zoome.
  const onWheelCapture = useCallback(
    (e: WheelEvent<HTMLDivElement>) => {
      if (!coarse) apiRef.current?.allowWheelZoom(e.ctrlKey || e.metaKey);
    },
    [coarse],
  );

  if (!piece) return null;
  const description = descriptionPiece(slug, `${piece.titre}.`);
  const poster = <PieceThumb slug={slug} className={styles.poster} alt={`Dessin de la pièce. ${descriptionDessin(slug, `${piece.titre}.`)}`} />;
  const interactive = use3D && !!meta;
  // Texte des commandes : visible en version normale, réservé aux lecteurs d'écran (et à l'infobulle) en version encastrée
  const texte = compact ? "sr-only" : undefined;
  const iconeSeule = compact ? styles.ctlIcon : "";

  return (
    <div className={[styles.viewer, className].filter(Boolean).join(" ")} data-compact={compact || undefined}>
      <div
        className={styles.stage}
        tabIndex={interactive ? 0 : undefined}
        role={interactive ? "group" : undefined}
        aria-label={interactive ? `Visionneuse 3D : ${piece.titreCourt}` : undefined}
        aria-describedby={interactive ? descId : undefined}
        onKeyDown={interactive ? onKeyDown : undefined}
        onWheelCapture={interactive ? onWheelCapture : undefined}
      >
        {meta ? (
          <SceneCanvas
            className={styles.scene}
            poster={poster}
            label={`Modèle 3D. ${description}`}
            shadows={tier === "high"}
            camera={CAMERA}
          >
            <ViewerScene
              meta={meta}
              apiRef={apiRef}
              autoRotate={auto}
              reducedMotion={reducedMotion}
              tier={tier}
              onInteract={onInteract}
            />
          </SceneCanvas>
        ) : (
          poster
        )}
      </div>

      {interactive && (
        <>
          <p id={descId} className="sr-only">
            Pièce en 3D. Faites glisser pour la faire tourner. Au clavier : flèches pour tourner, plus et moins pour zoomer, Début pour revenir à la vue
            d’origine.
          </p>
          <div className={styles.ui}>
            <div className={styles.top}>
              <button
                type="button"
                className={`btn btn--ghost btn--sm ${styles.ctl} ${iconeSeule}`}
                title={compact ? "Réinitialiser la vue" : undefined}
                onClick={reset}
              >
                <ResetIcon />
                <span className={texte}>Réinitialiser la vue</span>
              </button>
            </div>
            <div className={styles.bottom}>
              <p className={styles.hint} data-hidden={engaged}>
                <span className={styles.hintPointer}>{coarse ? "Glisser pour tourner · Pincer pour zoomer" : "Glisser pour tourner · Ctrl + molette pour zoomer"}</span>
                <span className={styles.hintKeys}>Flèches : tourner · + et − : zoomer · Début : réinitialiser</span>
              </p>
              <div className={styles.group} role="group" aria-label="Faire tourner la pièce">
                <button
                  type="button"
                  className={`btn btn--ghost btn--sm ${styles.ctl} ${styles.ctlIcon}`}
                  aria-label="Tourner vers la gauche"
                  title="Tourner vers la gauche"
                  onClick={() => apiRef.current?.turn(-STEP)}
                >
                  <Icon name="arrow-left" size={20} />
                </button>
                {!reducedMotion && (
                  <button
                    type="button"
                    className={`btn btn--ghost btn--sm ${styles.ctl} ${iconeSeule}`}
                    aria-pressed={auto}
                    title={compact ? "Rotation automatique" : undefined}
                    onClick={toggleAuto}
                  >
                    <Icon name="rotate" size={18} />
                    <span className={texte}>Rotation automatique</span>
                  </button>
                )}
                <button
                  type="button"
                  className={`btn btn--ghost btn--sm ${styles.ctl} ${styles.ctlIcon}`}
                  aria-label="Tourner vers la droite"
                  title="Tourner vers la droite"
                  onClick={() => apiRef.current?.turn(STEP)}
                >
                  <Icon name="arrow-right" size={20} />
                </button>
              </div>
            </div>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {message}
          </span>
        </>
      )}

      {/* Simple légende : pas de pastille posée sur le dessin */}
      {ready && !use3D && (
        <p className={styles.lightNote}>
          {webgl ? "Mode léger : le dessin de la pièce remplace le modèle 3D." : "Votre navigateur n’affiche pas la 3D : voici le dessin de la pièce."}
        </p>
      )}
    </div>
  );
}
