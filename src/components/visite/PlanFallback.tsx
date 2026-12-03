/**
 * Repli léger sans 3D (mode léger, pas de WebGL, chargement) : le plan du musée vu de dessus, dessiné au trait,
 * avec le lieu de l'étape mis en valeur et les mêmes étiquettes que la maquette (Entrée, Hall, Salle Énergie).
 * Tout est calculé à partir de `museumLayout.ts` (DIM, ANGLE_AILE, LIEUX) : aucune cote en dur.
 * Les étiquettes sont un repère redondant (aria-hidden, hors tabulation) : la progression au clavier est dans la liste des étapes.
 */
import type { CSSProperties } from "react";
import { ANGLE_AILE, DIM, LIEUX, MAQUETTE, type LieuSlug } from "@/components/three/museumLayout";
import { type NumeroEtape } from "@/data/visite";
import { ETAPE_DU_LIEU, LIEU_DE_L_ETAPE, LIEUX_RACONTES } from "./lieux";
import styles from "./PlanFallback.module.css";

const { hallR, wingL, wingW, porchW, porchD } = DIM;

/** Cadre de la vue (en mètres) : le plan complet avec une marge pour les étiquettes. */
const X0 = -(hallR + wingL) * Math.cos(Math.PI / 6) - wingW * 0.5 * Math.sin(Math.PI / 6) - 1.6;
const W = -2 * X0;
const Z0 = -(hallR + wingL) - 1.8;
const Z1 = (hallR + wingL) * Math.sin(Math.PI / 6) + (wingW / 2) * Math.cos(Math.PI / 6) + 2.2;
const H = Z1 - Z0;

const SALLES = ["energie", "sante", "communication"] as const;
const deg = (rad: number) => (rad * 180) / Math.PI;

/** Position d'une étiquette (en %, dans le cadre du plan). */
function pct(x: number, z: number): CSSProperties {
  return { left: `${((x - X0) / W) * 100}%`, top: `${((z - Z0) / H) * 100}%` };
}

interface Props {
  etape: NumeroEtape;
  /** Étape suivante demandée par un clic sur une étiquette. */
  onGo?: (n: number) => void;
}

function Forme({ lieu, actif }: { lieu: LieuSlug; actif: boolean }) {
  const traits = { stroke: MAQUETTE.arete, strokeWidth: 0.14, strokeLinejoin: "round" as const };
  const fill = actif ? "url(#visite-hachures)" : MAQUETTE.face;
  const halo = actif ? { stroke: "var(--lime-404)", strokeWidth: 1.1, fill: "none", strokeLinejoin: "round" as const } : null;

  if (lieu === "hall") {
    return (
      <>
        {halo && <circle r={hallR} {...halo} />}
        <circle r={hallR} fill={MAQUETTE.face} {...traits} />
        {actif && <circle r={hallR} fill="url(#visite-hachures)" />}
        <circle r={hallR - 0.7} fill="none" stroke={MAQUETTE.arete} strokeWidth={0.06} opacity={0.5} />
      </>
    );
  }
  if (lieu === "entree") {
    const p = { x: -porchW / 2, y: hallR - 0.3, width: porchW, height: porchD + 0.3 };
    return (
      <>
        {halo && <rect {...p} {...halo} />}
        <rect {...p} fill={MAQUETTE.face} {...traits} />
        {actif && <rect {...p} fill="url(#visite-hachures)" />}
        <rect x={-0.8} y={hallR + porchD - 0.2} width={1.6} height={0.4} fill={MAQUETTE.porte} />
      </>
    );
  }
  const slug = lieu as (typeof SALLES)[number];
  const aile = { x: hallR - 0.4, y: -wingW / 2, width: wingL + 0.4, height: wingW };
  return (
    <g transform={`rotate(${deg(ANGLE_AILE[slug])})`}>
      {halo && <rect {...aile} {...halo} />}
      <rect {...aile} fill={MAQUETTE.face} {...traits} />
      {actif && <rect {...aile} fill={fill} />}
    </g>
  );
}

export function PlanFallback({ etape, onGo }: Props) {
  const lieuActif = LIEU_DE_L_ETAPE[etape];
  return (
    <div className={styles.zone}>
      <div className={styles.plan} style={{ "--ratio": W / H } as CSSProperties}>
        <svg className={styles.svg} viewBox={`${X0} ${Z0} ${W} ${H}`} aria-hidden="true" focusable="false">
          <defs>
            <pattern id="visite-hachures" width="0.7" height="0.7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="0.7" stroke={MAQUETTE.arete} strokeWidth="0.09" opacity="0.38" />
            </pattern>
          </defs>
          {/* ailes d'abord, puis hall et porche par-dessus pour que les jonctions restent propres */}
          {SALLES.map((s) => (
            <Forme key={s} lieu={s} actif={lieuActif === s} />
          ))}
          <Forme lieu="hall" actif={lieuActif === "hall"} />
          <Forme lieu="entree" actif={lieuActif === "entree"} />
        </svg>

        {LIEUX_RACONTES.map((slug) => {
          const [x, , z] = LIEUX[slug].centre;
          // l'étiquette de l'entrée se place sous le porche, celle du hall au centre, celle de l'aile au milieu de l'aile
          const place = slug === "entree" ? pct(0, hallR + porchD + 1.5) : slug === "hall" ? pct(0, 0) : pct(x, z);
          const n = ETAPE_DU_LIEU[slug];
          return (
            <button
              key={slug}
              type="button"
              className={styles.tag}
              style={place}
              data-active={lieuActif === slug ? "true" : undefined}
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => n && onGo?.(n)}
            >
              {LIEUX[slug].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
