import type { CSSProperties, ReactNode } from "react";
import { DeckleDefs } from "./deckle";
import { FermoirLaiton, SignetRuban } from "./decor";
import styles from "./Livre.module.css";

export interface FeuilleQuiTourne {
  sens: "suivant" | "precedent";
  /** Face visible au départ du mouvement. */
  recto: ReactNode;
  /** Face visible à l'arrivée (de l'autre côté du dos). */
  verso: ReactNode;
}

/**
 * Le livre ouvert : couverture de cuir cousue, fermoir de laiton, signet de soie, deux pages de papier
 * (l'une à côté de l'autre dès 820 px, empilées en dessous) et la feuille qui tourne (rotateY en CSS 3D).
 * Pur décor + mise en page : tout le contenu arrive en `gauche` / `droite`.
 */
export function Livre({
  gauche,
  droite,
  feuille = null,
  chargement = false,
  vide = false,
  cleEntree,
  hauteurPage,
  mesure,
}: {
  gauche: ReactNode;
  droite: ReactNode;
  feuille?: FeuilleQuiTourne | null;
  chargement?: boolean;
  /** Carnet vierge : en affichage empilé, seule la page de droite (le message) reste visible. */
  vide?: boolean;
  /** Change à chaque nouvelle double page en affichage empilé : relance l'animation d'entrée. */
  cleEntree?: string;
  /** Hauteur commune à toutes les doubles pages (px), mesurée par `MesureurPages` : le livre ne change jamais de taille. */
  hauteurPage?: number;
  /** Répliques invisibles servant à mesurer cette hauteur (livre ouvert seulement). */
  mesure?: ReactNode;
}) {
  return (
    <div
      className={styles.livre}
      data-carnet="livre"
      data-chargement={chargement || undefined}
      data-vide={vide || undefined}
      data-tourne={feuille?.sens}
      style={hauteurPage ? ({ "--page-h": `${hauteurPage}px` } as CSSProperties) : undefined}
    >
      <DeckleDefs />
      <div className={styles.bloc} inert={feuille ? true : undefined}>
        <div key={`g-${cleEntree ?? ""}`} className={`${styles.demi} ${styles.gauche}`}>
          <span className={styles.tranche} aria-hidden="true">
            <span className={styles.epaisseur} />
          </span>
          {gauche}
        </div>
        <div key={`d-${cleEntree ?? ""}`} className={`${styles.demi} ${styles.droite}`}>
          <span className={styles.tranche} aria-hidden="true">
            <span className={styles.epaisseur} />
          </span>
          {droite}
        </div>

        {feuille && (
          <>
            <span className={`${styles.ombre} ${styles.ombreGauche}`} aria-hidden="true" />
            <span className={`${styles.ombre} ${styles.ombreDroite}`} aria-hidden="true" />
            <div
              className={`${styles.feuille} ${feuille.sens === "suivant" ? styles.feuilleDroite : styles.feuilleGauche}`}
              aria-hidden="true"
              inert
            >
              <div className={`${styles.face} ${styles.recto}`}>{feuille.recto}</div>
              <div className={`${styles.face} ${styles.verso}`}>{feuille.verso}</div>
            </div>
          </>
        )}

        <span className={styles.reliure} aria-hidden="true" />
        {mesure}
      </div>
      <FermoirLaiton className={styles.fermoir} />
      <SignetRuban className={styles.signet} />
    </div>
  );
}
