"use client";

/**
 * Barre du bas : « Étape précédente » et « Étape suivante » portent le TITRE de l'étape voisine (grammaire Saydnaya),
 * et, entre les deux, le lecteur de la narration vocale (affiché seulement si une voix française existe).
 *  - la voix ne démarre que sur clic ; Pause / Reprendre ; Arrêter ; barre de progression ESTIMÉE ;
 *  - « Transcription » affiche / masque le texte du récit (la phrase lue y est surlignée) ;
 *  - l'état (lecture, pause, fin) est annoncé dans une zone aria-live.
 * Téléphone : barre collante en bas d'écran, sur deux rangées (lecteur, puis précédent / suivant).
 */
import Link from "next/link";
import type { Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import { ETAPES, NB_ETAPES, etapeHref, type NumeroEtape } from "@/data/visite";
import { clicInterne } from "./Stepper";
import type { Narration } from "./useNarration";
import styles from "./Bar.module.css";

interface Props {
  etape: NumeroEtape;
  narration: Narration;
  recitOuvert: boolean;
  onToggleRecit: () => void;
  onGo: (n: number) => void;
  /** Placement dans la grille de la page. */
  className?: string;
  /** Élément racine (la page mesure sa hauteur pour garder les éléments focalisés hors de la barre collante). */
  rootRef?: Ref<HTMLDivElement>;
}

/** Où mène la fin de la visite (le souvenir de 2046). */
export const HREF_FIN = "/souvenir";

function Arreter() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <rect x="6" y="6" width="12" height="12" rx="1.5" />
    </svg>
  );
}

/** 83 s -> « 1:23 » */
function duree(secondes: number) {
  const s = Math.max(0, Math.round(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function Bar({ etape, narration: n, recitOuvert, onToggleRecit, onGo, className, rootRef }: Props) {
  const precedente = etape > 1 ? ETAPES[etape - 2] : null;
  const suivante = etape < NB_ETAPES ? ETAPES[etape] : null;
  const actif = n.status !== "idle";
  const libelle = n.status === "playing" ? "Pause" : n.status === "paused" ? "Reprendre" : "Écouter le récit";
  const pourcent = Math.round(n.progress * 100);

  return (
    <div ref={rootRef} className={[styles.bar, className].filter(Boolean).join(" ")} role="group" aria-label="Commandes de la visite" data-sans-precedent={precedente ? undefined : "true"}>
      {precedente && (
        <a className={`${styles.nav} ${styles.prev}`} href={etapeHref(precedente.numero)} onClick={(e) => clicInterne(e, () => onGo(precedente.numero))}>
          <span className={styles.kicker}>
            <Icon name="arrow-left" size={14} />
            Étape précédente
          </span>
          <span className="sr-only"> : </span>
          <span className={styles.titre}>{precedente.nom}</span>
        </a>
      )}

      {n.available ? (
        <div className={styles.player} role="group" aria-label="Narration vocale de l’étape">
          <div className={styles.rangee}>
            <button type="button" className={`btn btn--primary btn--sm ${styles.play}`} onClick={n.toggle}>
              <Icon name={n.status === "playing" ? "pause" : "play"} size={18} />
              {libelle}
            </button>
            {actif && (
              <button type="button" className={`btn btn--ghost btn--sm ${styles.stop}`} onClick={n.stop}>
                <Arreter />
                <span className={styles.stopTexte}>Arrêter</span>
              </button>
            )}
            <button type="button" className={`btn btn--ghost btn--sm ${styles.transcription}`} aria-pressed={recitOuvert} onClick={onToggleRecit}>
              <Icon name="text" size={18} />
              <span>Transcription</span>
            </button>
          </div>
          <div className={styles.ligne}>
            <div
              className={styles.piste}
              role="progressbar"
              aria-label="Progression de la narration (estimée)"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pourcent}
              aria-valuetext={actif ? `${duree(n.elapsed)} sur environ ${duree(n.total)}` : `Durée estimée : ${duree(n.total)}`}
            >
              <span style={{ width: `${pourcent}%` }} />
            </div>
            <span className={styles.temps} aria-hidden="true">
              {duree(n.elapsed)} / ≈ {duree(n.total)}
            </span>
          </div>
        </div>
      ) : (
        <p className={styles.astuce}>
          <kbd>←</kbd> <kbd>→</kbd> <span>pour changer d’étape</span>
        </p>
      )}

      {suivante ? (
        <a className={`${styles.nav} ${styles.next}`} href={etapeHref(suivante.numero)} onClick={(e) => clicInterne(e, () => onGo(suivante.numero))}>
          <span className={styles.kicker}>
            Étape suivante
            <Icon name="arrow-right" size={14} />
          </span>
          <span className="sr-only"> : </span>
          <span className={styles.titre}>{suivante.nom}</span>
        </a>
      ) : (
        <Link className={`${styles.nav} ${styles.next}`} href={HREF_FIN}>
          <span className={styles.kicker}>
            Pour finir
            <Icon name="arrow-right" size={14} />
          </span>
          <span className="sr-only"> : </span>
          <span className={styles.titre}>Retrouver le souvenir</span>
        </Link>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {n.message}
      </p>
    </div>
  );
}
