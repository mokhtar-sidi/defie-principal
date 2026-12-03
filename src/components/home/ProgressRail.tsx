"use client";

import { CHAPITRES } from "./content";
import styles from "./ProgressRail.module.css";

/**
 * Ponctuation de progression des chapitres. Ordinateur : rail vertical de vrais boutons (aller au chapitre) ;
 * mobile : simple filet de progression décoratif. L'étape courante prend le vert vif (sélection).
 * La jauge se remplit via la variable CSS --p posée sur la scène.
 */
export function ProgressRail({ active, onGo }: { active: number; onGo: (i: number) => void }) {
  return (
    <>
      <nav className={styles.rail} aria-label="Chapitres de l’accueil">
        <ol className={styles.list}>
          {CHAPITRES.map((c, i) => (
            <li key={c.id} className={styles.li}>
              <button
                type="button"
                className={styles.item}
                aria-label={`Aller au chapitre : ${c.nom}`}
                aria-current={active === i ? "step" : undefined}
                onClick={() => onGo(i)}
              >
                <span className={styles.tip} aria-hidden="true">
                  {c.nom}
                </span>
                <span className={styles.dot} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        <span className={styles.track} aria-hidden="true">
          <i className={styles.fill} />
        </span>
      </nav>
      <div className={styles.bar} aria-hidden="true">
        <i className={styles.barFill} />
      </div>
    </>
  );
}
