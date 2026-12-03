import { useId, type ReactNode } from "react";
import { SCHEMA } from "@/data/souvenir";
import styles from "./SchemaDialog.module.css";

/**
 * Schéma simplifié en SVG : panneaux solaires → régulateur → batterie (local technique) → lampes.
 * Deux mises en page (horizontale / verticale) qui partagent les mêmes pictogrammes (repère 100 × 100).
 * Les flèches « marchent » quelques fois puis s'arrêtent ; statiques si la réduction des animations est active.
 */

/* ── Pictogrammes (repère 100 × 100) ── */
function Panneaux() {
  const rayons = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return <line key={i} x1={78 + c * 15} y1={24 + s * 15} x2={78 + c * 21} y2={24 + s * 21} className={styles.trait} />;
  });
  return (
    <g>
      <circle cx="78" cy="24" r="10.5" className={styles.laiton} />
      {rayons}
      <polygon points="8,82 28,44 88,44 68,82" className={styles.cellule} />
      <path d="M18 63H78M48 44 28 82M68 44 48 82" className={styles.grille} />
      <path d="M38 82V94M16 94H60" className={styles.trait} />
    </g>
  );
}

function Regulateur() {
  return (
    <g>
      <path d="M2 50H18M82 50H98" className={styles.trait} />
      <rect x="18" y="24" width="64" height="52" rx="6" className={styles.papier2} />
      <circle cx="40" cy="52" r="13" className={styles.contour} />
      <path d="M40 52 48 43" className={styles.trait} />
      <circle cx="66" cy="38" r="3.4" className={styles.laiton} />
      <rect x="57" y="50" width="17" height="8" rx="2" className={styles.contour} />
      <path d="M30 76V84M70 76V84" className={styles.trait} />
    </g>
  );
}

function Batterie() {
  return (
    <g>
      <rect x="10" y="30" width="70" height="44" rx="5" className={styles.papier2} />
      <rect x="80" y="43" width="9" height="18" rx="2" className={styles.encre} />
      <rect x="19" y="39" width="15" height="26" rx="2" className={styles.charge} />
      <rect x="38" y="39" width="15" height="26" rx="2" className={styles.charge} />
      <rect x="57" y="39" width="15" height="26" rx="2" className={styles.charge} />
      <path d="M22 86H66" className={styles.trait} />
    </g>
  );
}

function Lampe({ glowId }: { glowId: string }) {
  return (
    <g>
      <circle cx="50" cy="64" r="36" fill={`url(#${glowId})`} />
      <path d="M50 2V26" className={styles.trait} />
      <path d="M30 58 40 26H60L70 58Z" className={styles.abatjour} />
      <circle cx="50" cy="63" r="6.5" className={styles.ampoule} />
      <path d="M50 76V86M36 73 31 81M64 73 69 81" className={styles.rayon} />
    </g>
  );
}

function Pictogramme({ id, glowId }: { id: string; glowId: string }) {
  switch (id) {
    case "panneaux":
      return <Panneaux />;
    case "regulateur":
      return <Regulateur />;
    case "batterie":
      return <Batterie />;
    default:
      return <Lampe glowId={glowId} />;
  }
}

function Lignes({ lignes, x, y, anchor = "middle", pas = 22 }: { lignes: readonly string[]; x: number; y: number; anchor?: "start" | "middle"; pas?: number }): ReactNode {
  return (
    <text className={styles.svgTexte} textAnchor={anchor}>
      {lignes.map((l, i) => (
        <tspan key={l} x={x} y={y + i * pas}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/* ── Mise en page horizontale : 820 × 330 ── */
const PAS_H = 205;
const X0_H = 102;

export function SchemaHorizontal() {
  const uid = useId().replace(/:/g, "");
  const glowId = `lueur-${uid}`;
  const titreId = `titre-${uid}`;
  const descId = `desc-${uid}`;
  return (
    <svg
      className={styles.svgH}
      viewBox="0 0 820 330"
      role="img"
      aria-labelledby={`${titreId} ${descId}`}
      focusable="false"
    >
      <title id={titreId}>{SCHEMA.titre}</title>
      <desc id={descId}>{SCHEMA.description}</desc>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" className={styles.lueurCentre} />
          <stop offset="1" className={styles.lueurBord} />
        </radialGradient>
      </defs>

      {SCHEMA.etapes.map((e, i) => {
        const cx = X0_H + i * PAS_H;
        return (
          <g key={e.id}>
            <g transform={`translate(${cx - 50} 18)`}>
              <Pictogramme id={e.id} glowId={glowId} />
            </g>
            <text className={styles.svgTitre} x={cx} y={162} textAnchor="middle">
              {e.titre}
            </text>
            <Lignes lignes={e.lignes} x={cx} y={188} />
          </g>
        );
      })}

      {/* Flèches entre les étapes */}
      {[0, 1, 2].map((i) => {
        const x1 = X0_H + i * PAS_H + 62;
        const x2 = X0_H + (i + 1) * PAS_H - 62;
        return (
          <g key={i}>
            <line x1={x1} y1={68} x2={x2 - 9} y2={68} className={styles.fleche} />
            <polygon points={`${x2},68 ${x2 - 11},62 ${x2 - 11},74`} className={styles.pointe} />
          </g>
        );
      })}

      {/* Le jour / le soir */}
      <g className={styles.temps}>
        <path d="M46 292H524M46 286V298M524 286V298" className={styles.accolade} />
        <text x="285" y="318" textAnchor="middle" className={styles.svgTemps}>
          LE JOUR : L’ÉNERGIE SE STOCKE
        </text>
        <path d="M548 292H786M548 286V298M786 286V298" className={styles.accolade} />
        <text x="667" y="318" textAnchor="middle" className={styles.svgTemps}>
          LE SOIR : ELLE ÉCLAIRE
        </text>
      </g>
    </svg>
  );
}

/* ── Mise en page verticale (téléphone) : 340 × 600 ── */
const HAUT_V = 118;
const ECART_V = 28;

export function SchemaVertical() {
  const uid = useId().replace(/:/g, "");
  const glowId = `lueur-${uid}`;
  const titreId = `titre-${uid}`;
  const descId = `desc-${uid}`;
  return (
    <svg
      className={styles.svgV}
      viewBox="0 0 340 600"
      role="img"
      aria-labelledby={`${titreId} ${descId}`}
      focusable="false"
    >
      <title id={titreId}>{SCHEMA.titre}</title>
      <desc id={descId}>{SCHEMA.description}</desc>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" className={styles.lueurCentre} />
          <stop offset="1" className={styles.lueurBord} />
        </radialGradient>
      </defs>

      {SCHEMA.etapes.map((e, i) => {
        const top = i * (HAUT_V + ECART_V);
        return (
          <g key={e.id}>
            <g transform={`translate(4 ${top + 8})`}>
              <Pictogramme id={e.id} glowId={glowId} />
            </g>
            <text className={styles.svgTitre} x={124} y={top + 40}>
              {e.titre}
            </text>
            <Lignes lignes={e.lignes} x={124} y={top + 66} anchor="start" pas={22} />
          </g>
        );
      })}

      {[0, 1, 2].map((i) => {
        const y1 = i * (HAUT_V + ECART_V) + HAUT_V + 2;
        const y2 = (i + 1) * (HAUT_V + ECART_V) + 2;
        return (
          <g key={i}>
            <line x1={54} y1={y1} x2={54} y2={y2 - 9} className={styles.fleche} />
            <polygon points={`54,${y2} 48,${y2 - 11} 60,${y2 - 11}`} className={styles.pointe} />
          </g>
        );
      })}
    </svg>
  );
}
