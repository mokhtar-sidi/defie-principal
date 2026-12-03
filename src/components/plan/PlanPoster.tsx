"use client";

/**
 * Repli léger (sans 3D, `?mode=light`, chargement) : plan d'architecte du musée en vue de dessus, au trait.
 * Mêmes informations et mêmes actions que la maquette : les trois ailes, le hall (pièce n° 1) et l'entrée sont de vrais liens.
 * La géométrie vient de ./layout (source unique, partagée avec la maquette 3D).
 */
import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { PIECE_CLE, SALLES, lienPiece, piecesDeSalle, type SalleSlug } from "@/data/collection";
import { ANGLE_AILE, MAQUETTE, type LieuSlug } from "@/components/three/museumLayout";
import {
  BASE_R,
  CANOPY,
  HALL_IN,
  HALL_OUT,
  LANDMARK_U,
  ORDRE,
  PLANTERS,
  PORCH_HALF,
  PORCH_Z,
  PORTALS,
  T,
  TREES,
  WING_U_OUT,
  toWorld,
  wingLoop,
  type Pt,
} from "./layout";
import styles from "./PlanPoster.module.css";

const VB = 16.6; // demi-côté du cadre (m)
const SPAN = VB * 2;
const pts = (list: readonly Pt[]) => list.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).join(" ");
const place = (slug: SalleSlug, u: number, v = 0): Pt => toWorld(ANGLE_AILE[slug], u, v);
const pct = (x: number, z: number): CSSProperties => ({ left: `${((x + VB) / SPAN) * 100}%`, top: `${((z + VB) / SPAN) * 100}%` });
const WALL = "#f8f4e8";
const FLOOR = "#f2ecdb";

interface Props {
  hover?: LieuSlug | null;
  selected?: SalleSlug | null;
  onHover?: (slug: LieuSlug | null) => void;
}

/** Objet-repère de chaque aile, vu de dessus. */
function Landmark({ slug }: { slug: SalleSlug }) {
  const th = (ANGLE_AILE[slug] * 180) / Math.PI;
  return (
    <g transform={`rotate(${th}) translate(${LANDMARK_U} 0)`} className={styles.landmark}>
      <circle r={1.62} fill="#ece5d2" />
      {slug === "energie" && (
        <>
          <rect x={-0.7} y={-1.25} width={1.4} height={2.5} fill="#34377a" />
          {[-0.75, -0.25, 0.25, 0.75].map((x) => (
            <line key={x} x1={x} y1={-1.25} x2={x} y2={1.25} className={styles.cell} />
          ))}
          {[-0.62, 0, 0.62].map((y) => (
            <line key={y} x1={-0.7} y1={y} x2={0.7} y2={y} className={styles.cell} />
          ))}
        </>
      )}
      {slug === "sante" && (
        <>
          <rect x={-0.65} y={-0.55} width={1.3} height={1.1} fill="#fbf8ef" />
          <rect x={-0.1} y={-0.45} width={0.2} height={0.9} fill={MAQUETTE.porte} stroke="none" />
          <rect x={-0.45} y={-0.1} width={0.9} height={0.2} fill={MAQUETTE.porte} stroke="none" />
          <rect x={0.86} y={-0.62} width={0.07} height={1.24} fill="#cfcab8" />
        </>
      )}
      {slug === "communication" && (
        <>
          <rect x={-1.12} y={-0.55} width={2.24} height={0.1} fill="#e1c98c" />
          <rect x={-1.12} y={0.45} width={2.24} height={0.1} fill="#e1c98c" />
          <rect x={-0.74} y={-0.5} width={1.48} height={1} fill={MAQUETTE.panneau} />
          {[-0.3, 0, 0.3].map((y) => (
            <line key={y} x1={-0.74} y1={y} x2={0.74} y2={y} className={styles.cell} />
          ))}
        </>
      )}
    </g>
  );
}

export function PlanPoster({ hover = null, selected = null, onHover }: Props) {
  const uid = useId();
  const hallLabel = "Hall : la pièce n° 1, la clé";
  const [ex, ez] = [0, PORCH_Z + 3.4];

  return (
    <div className={styles.root} data-poster="plan">
      <div className={styles.frame}>
        <svg className={styles.svg} viewBox={`${-VB} ${-VB} ${SPAN} ${SPAN}`} role="group" aria-label="Plan du musée vu de dessus" focusable="false">
          {/* socle de la maquette, arbres, allée */}
          <circle r={BASE_R} className={styles.base} />
          <circle r={BASE_R - 0.7} className={styles.baseRing} />
          <path d={`M -2.3 ${PORCH_Z + 3.7} L -3.1 ${BASE_R - 0.5} M 2.3 ${PORCH_Z + 3.7} L 3.1 ${BASE_R - 0.5}`} className={styles.path} />
          {TREES.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.z} r={t.r} className={styles.tree} />
          ))}

          {/* auvent de panneaux : cellules */}
          <g className={styles.canopy}>
            <rect x={-CANOPY.half} y={CANOPY.zBack} width={CANOPY.half * 2} height={CANOPY.zFront - CANOPY.zBack} />
            {[-1.2, 0, 1.2].map((x) => (
              <line key={x} x1={x} y1={CANOPY.zBack} x2={x} y2={CANOPY.zFront} className={styles.cell} />
            ))}
            <line x1={-CANOPY.half} y1={(CANOPY.zBack + CANOPY.zFront) / 2} x2={CANOPY.half} y2={(CANOPY.zBack + CANOPY.zFront) / 2} className={styles.cell} />
          </g>
          {PLANTERS.map((p) => (
            <rect key={p.x} x={p.x - p.w / 2} y={p.z - p.d / 2} width={p.w} height={p.d} className={styles.planter} />
          ))}

          {/* ailes : de vrais liens vers les salles */}
          {ORDRE.map((slug) => {
            const salle = SALLES.find((s) => s.slug === slug)!;
            const outer = wingLoop(T, 12).map(([u, v]) => place(slug, u, v));
            const inner = wingLoop(0, 12).map(([u, v]) => place(slug, u, v));
            const n = piecesDeSalle(slug).length;
            return (
              <Link
                key={slug}
                href={`/salle/${slug}`}
                className={styles.wing}
                data-hover={hover === slug || undefined}
                data-selected={selected === slug || undefined}
                style={{ "--teinte": salle.teinte } as CSSProperties}
                aria-label={`${salle.titre} : ${n} pièces`}
                onPointerEnter={() => onHover?.(slug)}
                onPointerLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(slug)}
                onBlur={() => onHover?.(null)}
              >
                <polygon points={pts(outer)} className={styles.wall} />
                <polygon points={pts(inner)} className={styles.floor} />
                <Landmark slug={slug} />
                <polygon points={pts(outer)} className={styles.ring} />
              </Link>
            );
          })}

          {/* hall circulaire : pièce n° 1 */}
          <Link
            href={lienPiece(PIECE_CLE, "plan")}
            className={styles.hall}
            data-hover={hover === "hall" || undefined}
            aria-label={hallLabel}
            onPointerEnter={() => onHover?.("hall")}
            onPointerLeave={() => onHover?.(null)}
            onFocus={() => onHover?.("hall")}
            onBlur={() => onHover?.(null)}
          >
            <circle r={HALL_OUT} className={styles.wall} />
            <circle r={HALL_IN} className={styles.floor} />
            <circle r={3.5} className={styles.inlay} />
            <circle r={1.9} className={styles.inlay} />
            {PORTALS.map((p) => (
              <rect key={p.angle} x={HALL_IN - 0.15} y={-p.inner} width={T + 0.3} height={p.inner * 2} className={styles.opening} transform={`rotate(${(p.angle * 180) / Math.PI})`} />
            ))}
            <rect x={-0.58} y={-0.58} width={1.16} height={1.16} className={styles.vitrine} />
            <circle r={0.2} cx={-0.15} cy={0} className={styles.key} />
            <line x1={0.05} y1={0} x2={0.35} y2={0} className={styles.key} />
            <circle r={HALL_OUT} className={styles.ring} />
          </Link>

          {/* entrée : porche, porte verte, visite guidée */}
          <Link
            href="/visite"
            className={styles.entry}
            data-hover={hover === "entree" || undefined}
            aria-label="Entrée du musée : commencer la visite guidée"
            onPointerEnter={() => onHover?.("entree")}
            onPointerLeave={() => onHover?.(null)}
            onFocus={() => onHover?.("entree")}
            onBlur={() => onHover?.(null)}
          >
            <rect x={-(PORCH_HALF + T)} y={4.6} width={PORCH_HALF + T - PORCH_HALF + 0} height={PORCH_Z + 0.25 - 4.6} className={styles.wall} />
            <rect x={PORCH_HALF} y={4.6} width={T} height={PORCH_Z + 0.25 - 4.6} className={styles.wall} />
            <rect x={-(PORCH_HALF + T)} y={PORCH_Z - 0.25} width={PORCH_HALF + T - 1.5} height={0.5} className={styles.wall} />
            <rect x={1.5} y={PORCH_Z - 0.25} width={PORCH_HALF + T - 1.5} height={0.5} className={styles.wall} />
            <rect x={-PORCH_HALF} y={4.9} width={PORCH_HALF * 2} height={PORCH_Z - 0.25 - 4.9} className={styles.floor} />
            <rect x={-1.46} y={PORCH_Z - 0.1} width={1.46} height={0.1} className={styles.door} />
            <rect x={0} y={PORCH_Z - 0.1} width={1.46} height={0.1} className={styles.door} />
            <rect x={-(PORCH_HALF + T)} y={4.6} width={(PORCH_HALF + T) * 2} height={PORCH_Z + 0.25 - 4.6} className={styles.ring} />
          </Link>

          {/* échelle */}
          <g className={styles.scale} transform={`translate(${-VB + 1.1} ${VB - 1.3})`}>
            <line x1={0} y1={0} x2={5} y2={0} />
            <line x1={0} y1={-0.28} x2={0} y2={0.28} />
            <line x1={5} y1={-0.28} x2={5} y2={0.28} />
          </g>
        </svg>

        {/* étiquettes (décoratives : les liens sont dans le dessin) */}
        <div className={styles.labels} aria-hidden="true" id={`${uid}-labels`}>
          {ORDRE.map((slug) => {
            const salle = SALLES.find((s) => s.slug === slug)!;
            const [x, z] = place(slug, WING_U_OUT + 2.1);
            return (
              <span key={slug} className={styles.pill} data-hover={hover === slug || undefined} data-selected={selected === slug || undefined} style={{ ...pct(x, z), "--teinte": salle.teinte } as CSSProperties}>
                <b>{salle.numero}</b> {salle.nom}
              </span>
            );
          })}
          <span className={styles.pill} data-hover={hover === "hall" || undefined} style={pct(0, 3.1)}>
            Hall · pièce n°&nbsp;1
          </span>
          <span className={styles.pill} data-hover={hover === "entree" || undefined} style={pct(ex, ez + 0.4)}>
            Entrée · visite guidée
          </span>
          <span className={styles.scaleLabel} style={pct(-VB + 3.6, VB - 2.2)}>
            5&nbsp;m
          </span>
        </div>
      </div>
    </div>
  );
}

/** Texte alternatif détaillé du plan (lu par les lecteurs d'écran, communs à la 3D et au repli). */
export const PLAN_DESCRIPTION =
  "Plan du musée en trèfle : un hall circulaire à coupole au centre, avec la vitrine de la pièce n° 1, la clé. Trois ailes partent du hall à cent vingt degrés : la salle Énergie au fond, avec un panneau solaire sur pied et une toiture en dents de scie ; la salle Santé à gauche, avec un colis médical sous une verrière en voûte ; la salle Communication à droite, avec une bobine de câble sous-marin sous un toit à deux pentes. L'entrée, face au visiteur, a une porte verte patinée sous un auvent de panneaux solaires.";
