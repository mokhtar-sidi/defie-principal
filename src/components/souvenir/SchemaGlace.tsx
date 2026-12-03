import { useId, type ReactNode } from "react";
import { SCHEMA } from "@/data/souvenir";
import styles from "./SchemaDialog.module.css";

/**
 * Schéma simplifié en SVG : de la glace du cratère à l'eau, à l'air et au carburant.
 * Extraire → fondre → séparer → vivre. Deux mises en page (horizontale / verticale) qui partagent les mêmes
 * pictogrammes (repère 100 × 100). Les flèches « marchent » quelques fois puis s'arrêtent ; statiques si la
 * réduction des animations est active.
 */

/* ── Pictogrammes (repère 100 × 100) ── */

/** Un robot récolte la glace au fond du cratère, à la lumière de son phare. */
function Extraire() {
  return (
    <g>
      <path d="M2 58H16C22 86 78 86 84 58H98" className={styles.trait} />
      <path d="M16 58C22 86 78 86 84 58Z" className={styles.sombre} />
      <path d="M26 70l3 -4 3 4 -3 4zM44 76l3 -4 3 4 -3 4zM62 70l3 -4 3 4 -3 4zM36 64l2 -3 2 3 -2 3z" className={styles.glace} />
      <path d="M58 40H86L88 52H56Z" className={styles.papier2} />
      <circle cx="62" cy="54" r="5" className={styles.contour} />
      <circle cx="82" cy="54" r="5" className={styles.contour} />
      <path d="M58 44L46 56L40 66" className={styles.trait} />
      <path d="M34 62L42 70L37 74L31 68Z" className={styles.encre} />
      <path d="M72 40V32" className={styles.trait} />
      <circle cx="70" cy="30" r="3" className={styles.laiton} />
      <path d="M66 32L52 50" className={styles.rayon} />
    </g>
  );
}

/** La chaleur change la glace en eau. */
function Fondre() {
  return (
    <g>
      <path d="M28 22L32 72Q33 78 40 78H60Q67 78 68 72L72 22" className={styles.trait} />
      <path d="M30.6 46L32 72Q33 77 40 77H60Q67 77 68 72L69.4 46Z" className={styles.eau} />
      <path d="M40 34l9 -6 9 6 -2 11h-14z" className={styles.glace} />
      <path d="M34 86q4 -4 0 -8M50 92q4 -4 0 -8 -4 -4 0 -8M66 86q4 -4 0 -8" className={styles.rayon} />
    </g>
  );
}

/** L'électricité des panneaux sépare l'eau en oxygène et en hydrogène. */
function Separer() {
  return (
    <g>
      <path d="M28 30C28 30 12 50 12 62A16 16 0 0 0 44 62C44 50 28 30 28 30Z" className={styles.eau} />
      <path d="M31 40L22 58H30L25 72L38 52H30L35 40Z" className={styles.laiton} />
      <path d="M46 52Q58 46 64 34M46 64Q58 70 64 80" className={styles.trait} />
      <circle cx="76" cy="28" r="14" className={styles.papier2} />
      <circle cx="76" cy="82" r="12" className={styles.papier2} />
      <text x="76" y="33" textAnchor="middle" className={styles.svgSymbole}>
        O<tspan dy="4" fontSize="10">2</tspan>
      </text>
      <text x="76" y="87" textAnchor="middle" className={styles.svgSymbole}>
        H<tspan dy="4" fontSize="10">2</tspan>
      </text>
    </g>
  );
}

/** Dans les modules, l'équipage boit, respire et refait le plein pour repartir. */
function Vivre({ glowId }: { glowId: string }) {
  return (
    <g>
      <circle cx="34" cy="58" r="30" fill={`url(#${glowId})`} />
      <path d="M8 76V58A26 26 0 0 1 60 58V76Z" className={styles.papier2} />
      <path d="M2 76H66" className={styles.trait} />
      <circle cx="24" cy="60" r="5.5" className={styles.hublot} />
      <circle cx="44" cy="60" r="5.5" className={styles.hublot} />
      <path d="M84 22C78 30 76 40 76 52V70H92V52C92 40 90 30 84 22Z" className={styles.papier2} />
      <circle cx="84" cy="44" r="3.6" className={styles.contour} />
      <path d="M76 60L70 72H76M92 60L98 72H92" className={styles.trait} />
      <path d="M79 72Q84 88 89 72Z" className={styles.flamme} />
    </g>
  );
}

function Pictogramme({ id, glowId }: { id: string; glowId: string }) {
  switch (id) {
    case "extraire":
      return <Extraire />;
    case "fondre":
      return <Fondre />;
    case "separer":
      return <Separer />;
    default:
      return <Vivre glowId={glowId} />;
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
    <svg className={styles.svgH} viewBox="0 0 820 330" role="img" aria-labelledby={`${titreId} ${descId}`} focusable="false">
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

      {/* Où cela se passe : le cratère, l'énergie des panneaux, les modules */}
      <g className={styles.temps}>
        <path d="M46 292H158M46 286V298M158 286V298" className={styles.accolade} />
        <text x="102" y="318" textAnchor="middle" className={styles.svgTemps}>
          DANS LE CRATÈRE
        </text>
        <path d="M250 292H572M250 286V298M572 286V298" className={styles.accolade} />
        <text x="411" y="318" textAnchor="middle" className={styles.svgTemps}>
          AVEC L’ÉNERGIE DES PANNEAUX
        </text>
        <path d="M660 292H772M660 286V298M772 286V298" className={styles.accolade} />
        <text x="717" y="318" textAnchor="middle" className={styles.svgTemps}>
          DANS LES MODULES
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
    <svg className={styles.svgV} viewBox="0 0 340 600" role="img" aria-labelledby={`${titreId} ${descId}`} focusable="false">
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
