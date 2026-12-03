import type { CSSProperties, PointerEvent, RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import { CHARNIERE, DEBUT, ENTREES, GRADUATIONS, fraction } from "./donnees";
import styles from "./Chronologie.module.css";

export interface HudRefs {
  racine: RefObject<HTMLDivElement | null>;
  annee: RefObject<HTMLSpanElement | null>;
  periode: RefObject<HTMLSpanElement | null>;
  rail: RefObject<HTMLDivElement | null>;
  prec: RefObject<HTMLButtonElement | null>;
  suiv: RefObject<HTMLButtonElement | null>;
  /** Titre du repère voisin, écrit par `useFrise` (sous « Précédent » / « Suivant »). */
  titrePrec: RefObject<HTMLSpanElement | null>;
  titreSuiv: RefObject<HTMLSpanElement | null>;
}

/**
 * Bandeau noir du bas (ordinateur seulement) : grande année repère, règle 2006 → 2046 (cliquer ou glisser à la souris),
 * boutons « Précédent / Suivant ». Les valeurs qui bougent au défilement sont écrites par `useFrise` (pas de re-rendu).
 */
export function Hud({
  refs,
  visibles,
  onAller,
  onRail,
}: {
  refs: HudRefs;
  visibles: ReadonlySet<string>;
  onAller: (sens: 1 | -1) => void;
  onRail: (e: PointerEvent<HTMLElement>) => void;
}) {
  return (
    <div ref={refs.racine} className={styles.hud} data-periode="documente">
      <div className={styles.hudAnnee} aria-hidden="true">
        <span ref={refs.annee} className={styles.hudNombre}>
          {DEBUT}
        </span>
        <span ref={refs.periode} className={styles.hudPeriode}>
          Histoire documentée
        </span>
      </div>

      <div ref={refs.rail} className={styles.rail} aria-hidden="true" onPointerDown={onRail} style={{ "--p": 0 } as CSSProperties}>
        <span className={styles.railLigne} />
        <span className={styles.railFait} />
        {GRADUATIONS.map((a) => (
          <span key={a} className={styles.railGrad} data-charniere={a === CHARNIERE} style={{ "--f": fraction(a) } as CSSProperties}>
            <i />
            <b>{a}</b>
          </span>
        ))}
        {ENTREES.map((p) => (
          <span
            key={p.slug}
            className={styles.railPoint}
            data-statut={p.statut}
            data-visible={visibles.has(p.slug)}
            style={{ "--f": fraction(p.annee) } as CSSProperties}
          />
        ))}
        <span className={styles.railCurseur} />
      </div>

      <div className={styles.hudBoutons}>
        <button ref={refs.prec} type="button" className={styles.hudBouton} aria-label="Repère précédent" aria-disabled="true" onClick={() => onAller(-1)}>
          <Icon name="arrow-left" size={18} />
          <span className={styles.hudTexte}>
            <span className={styles.hudSens}>Précédent</span>
            <span ref={refs.titrePrec} className={styles.hudTitre} />
          </span>
        </button>
        <button ref={refs.suiv} type="button" className={styles.hudBouton} aria-label="Repère suivant" onClick={() => onAller(1)}>
          <span className={`${styles.hudTexte} ${styles.hudTexteFin}`}>
            <span className={styles.hudSens}>Suivant</span>
            <span ref={refs.titreSuiv} className={styles.hudTitre} />
          </span>
          <Icon name="arrow-right" size={18} />
        </button>
      </div>
    </div>
  );
}
