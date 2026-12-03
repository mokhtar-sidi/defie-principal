import type { CSSProperties, PointerEvent, RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import { CHARNIERE, DEBUT, ENTREES, type Disposition } from "./donnees";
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
 * boutons « Précédent / Suivant » titrés. Les valeurs qui bougent au défilement sont écrites par `useFrise` (pas de re-rendu).
 */
export function Hud({
  refs,
  dispo,
  onAller,
  onRail,
}: {
  refs: HudRefs;
  dispo: Disposition;
  onAller: (sens: 1 | -1) => void;
  onRail: (e: PointerEvent<HTMLElement>) => void;
}) {
  const total = Math.max(dispo.total, 0.0001);
  const f = (u: number) => Math.min(1, Math.max(0, u / total));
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

      <div
        ref={refs.rail}
        className={styles.rail}
        aria-hidden="true"
        onPointerDown={onRail}
        style={{ "--p": 0, "--fh": f(dispo.charniere) } as CSSProperties}
      >
        <span className={styles.railLigne} />
        <span className={styles.railFait} />
        {dispo.graduations.map((g) => (
          <span key={g.annee} className={styles.railGrad} data-charniere={g.annee === CHARNIERE} style={{ "--f": f(g.u) } as CSSProperties}>
            <i />
            <b>{g.annee}</b>
          </span>
        ))}
        {ENTREES.filter((p) => dispo.placements[p.slug]).map((p) => (
          <span
            key={p.slug}
            className={styles.railPoint}
            data-statut={p.statut}
            style={{ "--f": f(dispo.placements[p.slug].u) } as CSSProperties}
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
