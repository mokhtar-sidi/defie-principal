/**
 * Repli léger sans 3D (mode léger, pas de WebGL, chargement) : le plan du musée vu de dessus, dessiné au trait,
 * avec la salle de la visite mise en valeur et les noms des salles, comme sur la maquette.
 * Tout est calculé à partir de `museumLayout.ts` (DIM, ANGLE_AILE, LIEUX) : aucune cote en dur, quel que soit le nombre d'ailes.
 * Les étiquettes sont un repère visuel redondant (aria-hidden) : la progression au clavier est dans la liste des étapes.
 */
import type { CSSProperties } from "react";
import { ANGLE_AILE, DIM, LIEUX, MAQUETTE, type LieuSlug } from "@/components/three/museumLayout";
import type { SalleSlug } from "@/data/collection";
import { type NumeroEtape } from "@/data/visite";
import { LIEU_DE_L_ETAPE } from "./lieux";
import styles from "./PlanFallback.module.css";

const { hallR, wingL, wingW, porchW, porchD } = DIM;

/** Les ailes du plan (autant que `ANGLE_AILE` en déclare). */
const AILES = Object.keys(ANGLE_AILE) as SalleSlug[];
/** L'aile s'enfonce un peu dans le hall pour que la jonction soit propre. */
const DEBUT_AILE = hallR - 0.4;
const deg = (rad: number) => (rad * 180) / Math.PI;

/** Cadre de la vue (en mètres) : le plan complet — hall, porche, ailes tournées — avec une marge pour les étiquettes. */
const CADRE = (() => {
  let x0: number = -hallR;
  let x1: number = hallR;
  let z0: number = -hallR;
  let z1: number = hallR + porchD;
  for (const slug of AILES) {
    const th = ANGLE_AILE[slug];
    for (const u of [DEBUT_AILE, hallR + wingL]) {
      for (const v of [-wingW / 2, wingW / 2]) {
        const x = u * Math.cos(th) - v * Math.sin(th);
        const z = u * Math.sin(th) + v * Math.cos(th);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
    }
  }
  const marge = 1.6;
  const haut = 1.8;
  const bas = 2.4;
  return { X0: x0 - marge, Z0: z0 - haut, W: x1 - x0 + 2 * marge, H: z1 - z0 + haut + bas };
})();
const { X0, Z0, W, H } = CADRE;

/** Position d'une étiquette (en %, dans le cadre du plan). */
function pct(x: number, z: number): CSSProperties {
  return { left: `${((x - X0) / W) * 100}%`, top: `${((z - Z0) / H) * 100}%` };
}

interface Props {
  etape: NumeroEtape;
}

function Forme({ lieu, actif }: { lieu: LieuSlug; actif: boolean }) {
  const traits = { stroke: MAQUETTE.arete, strokeWidth: 0.14, strokeLinejoin: "round" as const };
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
  const aile = { x: DEBUT_AILE, y: -wingW / 2, width: wingL + 0.4, height: wingW };
  return (
    <g transform={`rotate(${deg(ANGLE_AILE[lieu])})`}>
      {halo && <rect {...aile} {...halo} />}
      <rect {...aile} fill={MAQUETTE.face} {...traits} />
      {actif && <rect {...aile} fill="url(#visite-hachures)" />}
    </g>
  );
}

export function PlanFallback({ etape }: Props) {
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
          {AILES.map((s) => (
            <Forme key={s} lieu={s} actif={lieuActif === s} />
          ))}
          <Forme lieu="hall" actif={lieuActif === "hall"} />
          <Forme lieu="entree" actif={lieuActif === "entree"} />
        </svg>

        {/* Le nom de chaque salle ; le hall et l'entrée ne sont nommés que s'ils sont le lieu de l'étape. */}
        {[...AILES, ...(lieuActif === "hall" || lieuActif === "entree" ? [lieuActif] : [])].map((slug) => {
          const lieu = LIEUX[slug];
          if (!lieu) return null;
          const [x, , z] = lieu.centre;
          const place = slug === "entree" ? pct(0, hallR + porchD + 1.5) : slug === "hall" ? pct(0, 0) : pct(x, z);
          return (
            <span key={slug} className={styles.tag} style={place} data-active={lieuActif === slug ? "true" : undefined} aria-hidden="true">
              {lieu.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
