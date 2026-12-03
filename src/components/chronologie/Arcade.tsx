import type { CSSProperties, Ref } from "react";
import styles from "./Chronologie.module.css";

/**
 * Décor de la frise : une enfilade d'arcades dessinée au trait fin (coupe d'architecture), en parallaxe.
 * Nombre PAIR de tuiles, centrées : la pile du milieu tombe exactement sur la charnière (2026).
 * Moitié gauche : traits sable (lumière chaude) ; moitié droite : traits indigo (lumière froide).
 */
const TUILES = 18;
/** Nombre de tuiles sur lesquelles la lumière passe du sable à l'indigo (transition douce, sans bord net). */
const FONDU = 8;

/** Mur plein percé d'une arcade (règle pair-impair) : ouverture de 304 sur 360, rayon 152. */
const MUR = "M0 58H360V700H0Z M28 700V250A152 152 0 0 1 332 250V700Z";
const OUVERTURE = "M28 700V250A152 152 0 0 1 332 250V700Z";

/** 0 = lumière sable, 1 = lumière indigo, avec une rampe centrée sur la charnière. */
function teinte(i: number): number {
  const t = (i + 0.5 - (TUILES - FONDU) / 2) / FONDU;
  return Math.round(Math.min(1, Math.max(0, t)) * 100) / 100;
}

export function Arcade({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={styles.arcade} aria-hidden="true">
      {Array.from({ length: TUILES }, (_, i) => (
        <span key={i} className={styles.tuile} style={{ "--t": teinte(i) } as CSSProperties}>
          <svg viewBox="0 0 360 720" preserveAspectRatio="xMidYMax meet" focusable="false">
            <path className={styles.arcFace} d={OUVERTURE} />
            <path className={styles.arcMur} d={MUR} fillRule="evenodd" />
            <rect className={styles.arcSol} x="0" y="700" width="360" height="20" />
            {/* corniche */}
            <path className={styles.arcTrait} d="M0 40H360M0 58H360" />
            {/* archivoltes */}
            <path className={styles.arcTrait} d="M40 700V250A140 140 0 0 1 320 250V700" />
            <path className={styles.arcTraitDoux} d="M52 700V250A128 128 0 0 1 308 250V700" />
            {/* claveau central et impostes */}
            <path className={styles.arcTrait} d="M172 110H188L193 138H167Z" />
            <path className={styles.arcTraitDoux} d="M28 250H52M308 250H332" />
            {/* socles des piles et ligne de sol */}
            <path className={styles.arcTraitDoux} d="M0 672H32V700M360 672H328V700" />
            <path className={styles.arcTrait} d="M0 700H360" />
          </svg>
        </span>
      ))}
    </div>
  );
}
