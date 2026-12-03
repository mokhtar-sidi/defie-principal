"use client";

/**
 * Repli léger (sans 3D, `?mode=light`, chargement) : plan d'architecte du musée en vue de dessus, au trait.
 * Mêmes informations et mêmes actions que la maquette : les quatre ailes, le hall (le cadran 2006 → 2046, vers la chronologie)
 * et l'entrée (vers la visite guidée) sont de vrais liens. La géométrie vient de ./layout (source unique, partagée avec la 3D).
 */
import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { NB_IMAGINEES, NB_REELLES, SALLES, piecesDeSalle, type SalleSlug } from "@/data/collection";
import { ANGLE_AILE, type LieuSlug } from "@/components/three/museumLayout";
import {
  BASE_R,
  CADRAN,
  CANOPY,
  HALL_IN,
  HALL_OUT,
  LANDMARK_U,
  ORDRE,
  PLANTERS,
  PORCH_HALF,
  PORCH_WALL_X,
  PORCH_Z,
  PORCH_Z0,
  PORTALS,
  T,
  TREES,
  WING_U_OUT,
  toWorld,
  wingLoop,
  type Pt,
} from "./layout";
import styles from "./PlanPoster.module.css";

const VB = 19.4; // demi-côté du cadre (m)
const SPAN = VB * 2;
const pts = (list: readonly Pt[]) => list.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`).join(" ");
const place = (slug: SalleSlug, u: number, v = 0): Pt => toWorld(ANGLE_AILE[slug], u, v);
const pct = (x: number, z: number): CSSProperties => ({ left: `${f3(((x + VB) / SPAN) * 100)}%`, top: `${f3(((z + VB) / SPAN) * 100)}%` });
const TAU = Math.PI * 2;
/** Arrondi au millimètre : le rendu serveur et le rendu client doivent produire les mêmes attributs SVG (sin/cos diffèrent au dernier chiffre). */
const f3 = (n: number) => Math.round(n * 1000) / 1000;

interface Props {
  hover?: LieuSlug | null;
  selected?: SalleSlug | null;
  onHover?: (slug: LieuSlug | null) => void;
}

/* ───────────── objets-repères vus de dessus (redressés : le dessin reste lisible quelle que soit l'orientation de l'aile) ───────────── */
const HELIX_Y = Array.from({ length: 61 }, (_, i) => -1.3 + (2.6 * i) / 60);
const HELIX_A = HELIX_Y.map((y, i) => `${i ? "L" : "M"} ${(0.55 * Math.sin((y / 1.04) * TAU)).toFixed(3)} ${y.toFixed(3)}`).join(" ");
const HELIX_B = HELIX_Y.map((y, i) => `${i ? "L" : "M"} ${(-0.55 * Math.sin((y / 1.04) * TAU)).toFixed(3)} ${y.toFixed(3)}`).join(" ");
const RUNGS = Array.from({ length: 11 }, (_, i) => {
  const y = -1.15 + (2.3 * i) / 10;
  return { y, x: 0.55 * Math.sin((y / 1.04) * TAU) };
});
const COILS = Array.from({ length: 16 }, (_, i) => (i / 16) * TAU);

function Glyph({ slug }: { slug: SalleSlug }) {
  switch (slug) {
    case "numerique":
      return (
        <>
          <rect x={-0.5} y={-0.95} width={1} height={1.9} rx={0.16} fill="#2c2e48" />
          <rect x={-0.4} y={-0.8} width={0.8} height={1.6} rx={0.07} fill="#5a61b8" />
          <rect x={-0.3} y={-0.55} width={0.46} height={0.3} rx={0.05} fill="none" className={styles.cell} />
          <rect x={-0.16} y={-0.12} width={0.46} height={0.3} rx={0.05} fill="none" className={styles.cell} />
          <line x1={-0.3} y1={0.52} x2={0.3} y2={0.52} className={styles.cell} />
        </>
      );
    case "espace":
      return (
        <>
          <circle r={0.3} fill="#d9d3c1" />
          <g transform="rotate(38)">
            <rect x={-0.27} y={-1.15} width={0.54} height={2.05} rx={0.08} fill="#f1ecdc" />
            <rect x={-0.34} y={-1.15} width={0.68} height={0.36} fill="#b8b39f" />
            <line x1={-0.27} y1={-0.2} x2={0.27} y2={-0.2} className={styles.cell} />
            <line x1={-0.27} y1={0.35} x2={0.27} y2={0.35} className={styles.cell} />
            <rect x={0.3} y={-0.7} width={0.12} height={0.7} fill="#e5dfcc" />
          </g>
        </>
      );
    case "sante":
      return (
        <>
          {RUNGS.map((r, i) => (
            <line key={i} x1={f3(r.x)} y1={f3(r.y)} x2={f3(-r.x)} y2={f3(r.y)} stroke={i % 2 ? "#4a4f9a" : "#b0603f"} className={styles.rung} />
          ))}
          <path d={HELIX_A} className={styles.strandA} />
          <path d={HELIX_B} className={styles.strandB} />
        </>
      );
    case "energie":
      return (
        <>
          <path d="M -1.55 0 a 1.55 1.55 0 1 0 3.1 0 a 1.55 1.55 0 1 0 -3.1 0 M -0.66 0 a 0.66 0.66 0 1 1 1.32 0 a 0.66 0.66 0 1 1 -1.32 0" fillRule="evenodd" fill="#dcd6c2" />
          {COILS.map((a) => (
            <line key={a} x1={f3(0.66 * Math.cos(a))} y1={f3(0.66 * Math.sin(a))} x2={f3(1.55 * Math.cos(a))} y2={f3(1.55 * Math.sin(a))} className={styles.coil} />
          ))}
          <circle r={0.26} fill="#c8c3af" />
        </>
      );
    default:
      return <rect x={-0.45} y={-0.45} width={0.9} height={0.9} fill="#e7e1ce" />;
  }
}

/** Objet-repère de chaque aile, vu de dessus, posé sur son socle rond. */
function Landmark({ slug }: { slug: SalleSlug }) {
  const [x, z] = place(slug, LANDMARK_U);
  return (
    <g transform={`translate(${x.toFixed(3)} ${z.toFixed(3)})`} className={styles.landmark}>
      <circle r={1.7} fill="#ece5d2" />
      <Glyph slug={slug} />
    </g>
  );
}

/** Le cadran 2006 → 2046 vu de dessus : anneau sur socle, une encoche par pièce (33 pleines, 17 en pointillé), aiguille sur 2026. */
function CadranGlyph() {
  const { plinthR, outer, inner, notchR, notchLen } = CADRAN;
  const N = NB_REELLES + NB_IMAGINEES;
  const dir = (phi: number, r: number): [number, number] => [f3(r * Math.sin(phi)), f3(-r * Math.cos(phi))];
  const phiM = ((NB_REELLES - 0.5) / N) * TAU;
  const [hx, hy] = dir(phiM, outer - 0.1);
  const [px, py] = dir(phiM, outer + 0.14);
  const [tx, ty] = [f3(Math.cos(phiM)), f3(Math.sin(phiM))];
  return (
    <g className={styles.cadran}>
      <circle r={plinthR} fill="#f1ecdc" />
      <path d={`M ${-outer} 0 a ${outer} ${outer} 0 1 0 ${2 * outer} 0 a ${outer} ${outer} 0 1 0 ${-2 * outer} 0 M ${-inner} 0 a ${inner} ${inner} 0 1 1 ${2 * inner} 0 a ${inner} ${inner} 0 1 1 ${-2 * inner} 0`} fillRule="evenodd" fill="#f8f4e8" />
      {Array.from({ length: N }, (_, i) => {
        const phi = (i / N) * TAU;
        if (i < NB_REELLES) {
          const [x1, y1] = dir(phi, notchR - notchLen / 2);
          const [x2, y2] = dir(phi, notchR + notchLen / 2);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={styles.tickReal} />;
        }
        return [-1, 0, 1].map((k) => {
          const [cx, cy] = dir(phi, notchR + k * 0.25);
          return <circle key={`${i}-${k}`} cx={cx} cy={cy} r={0.085} className={styles.dotImag} />;
        });
      })}
      <line x1={0} y1={0} x2={hx} y2={hy} className={styles.hand} />
      <polygon points={`${px},${py} ${f3(px + tx * 0.55)},${f3(py + ty * 0.55)} ${f3(px + tx * 0.2 + (px / 2.64) * 0.3)},${f3(py + ty * 0.2 + (py / 2.64) * 0.3)}`} className={styles.flag} />
      <circle r={0.2} className={styles.hub} />
    </g>
  );
}

export function PlanPoster({ hover = null, selected = null, onHover }: Props) {
  const uid = useId();
  const hallLabel = "Hall : le cadran 2006 → 2046, ouvrir la chronologie";
  const [ex, ez] = [0, PORCH_Z + 3.4];

  return (
    <div className={styles.root} data-poster="plan">
      <div className={styles.frame}>
        <svg className={styles.svg} viewBox={`${-VB} ${-VB} ${SPAN} ${SPAN}`} role="group" aria-label="Plan du musée vu de dessus" focusable="false">
          {/* socle de la maquette, arbres, allée */}
          <circle r={BASE_R} className={styles.base} />
          <circle r={BASE_R - 0.7} className={styles.baseRing} />
          <path d={`M -2.5 ${PORCH_Z + 3.7} L -3.5 ${BASE_R - 0.5} M 2.5 ${PORCH_Z + 3.7} L 3.5 ${BASE_R - 0.5}`} className={styles.path} />
          {TREES.map((t, i) => (
            <circle key={i} cx={f3(t.x)} cy={f3(t.z)} r={f3(t.r)} className={styles.tree} />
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

          {/* hall circulaire : le cadran 2006 → 2046, vers la chronologie */}
          <Link
            href="/chronologie"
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
            <circle r={5.5} className={styles.inlay} />
            <circle r={3.4} className={styles.inlay} />
            {PORTALS.map((p) => (
              <rect key={p.angle} x={HALL_IN - 0.15} y={-p.inner} width={T + 0.3} height={p.inner * 2} className={styles.opening} transform={`rotate(${(p.angle * 180) / Math.PI})`} />
            ))}
            <CadranGlyph />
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
            <rect x={-PORCH_WALL_X} y={PORCH_Z0} width={T} height={PORCH_Z + 0.25 - PORCH_Z0} className={styles.wall} />
            <rect x={PORCH_HALF} y={PORCH_Z0} width={T} height={PORCH_Z + 0.25 - PORCH_Z0} className={styles.wall} />
            <rect x={-PORCH_WALL_X} y={PORCH_Z - 0.25} width={PORCH_WALL_X - 1.5} height={0.5} className={styles.wall} />
            <rect x={1.5} y={PORCH_Z - 0.25} width={PORCH_WALL_X - 1.5} height={0.5} className={styles.wall} />
            <rect x={-PORCH_HALF} y={PORCH_Z0 + 0.3} width={PORCH_HALF * 2} height={PORCH_Z - 0.25 - PORCH_Z0 - 0.3} className={styles.floor} />
            <rect x={-1.46} y={PORCH_Z - 0.1} width={1.46} height={0.1} className={styles.door} />
            <rect x={0} y={PORCH_Z - 0.1} width={1.46} height={0.1} className={styles.door} />
            <rect x={-PORCH_WALL_X} y={PORCH_Z0} width={PORCH_WALL_X * 2} height={PORCH_Z + 0.25 - PORCH_Z0} className={styles.ring} />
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
          <span className={styles.pill} data-hover={hover === "hall" || undefined} style={pct(0, 4.5)}>
            Hall · chronologie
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
  "Plan du musée en croix à quarante-cinq degrés : un grand hall circulaire à coupole au centre, avec le cadran 2006 → 2046, un anneau sur socle dont les cinquante encoches représentent les cinquante pièces du musée, trente-trois pleines en laiton pour les faits documentés et dix-sept en pointillé pour les scénarios imaginés, l'aiguille marquant 2026. Quatre ailes partent du hall en diagonale : en avant à gauche la salle Numérique et IA, avec un smartphone géant sous un toit-terrasse à antennes ; en arrière à gauche la salle Espace et univers, avec un télescope sous une coupole d'observatoire ; en arrière à droite la salle Santé et vivant, avec une double hélice d'ADN sous une verrière en voûte ; en avant à droite la salle Énergie et planète, avec un anneau de fusion sous une toiture en dents de scie. L'entrée, face au visiteur, a une porte verte patinée sous un auvent de panneaux solaires, dans le creux entre les deux ailes avant : elle mène à la visite guidée.";
