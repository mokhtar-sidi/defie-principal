/**
 * Le monde sous l'avion, année par année. Chaque étape du vol décrit ce que l'on doit voir au sol par des
 * paramètres continus, interpolés le long de la trajectoire : le paysage se transforme sans coupure.
 *
 * Repère : l'avion vole vers −Z. L'étape i est survolée en z = −i · PAS. Unités : mètres.
 */
import type { Ciel } from "@/data/frise-base";

/** Distance au sol entre deux années (m). */
export const PAS = 620;
/** Altitude de vol au-dessus du sol (m). */
export const ALTITUDE = 170;

export interface Monde {
  /** Sable du désert (1) → sol cultivé ou urbain (0). */
  desert: number;
  /** Densité de constructions, de 0 (vide) à 1 (centre-ville). */
  ville: number;
  /** Hauteur typique des immeubles (m). */
  hauteur: number;
  /** Végétation : parcs, arbres, jardins. */
  vert: number;
  /** Champs de panneaux solaires. */
  solaire: number;
  /** Circulation sur l'autoroute (0 : vide ; 2039 : la route est devenue jardin). */
  voitures: number;
  /** L'autoroute existe-t-elle encore (1) ou est-elle un jardin (0) ? */
  route: number;
  /** Fenêtres allumées (la nuit, ou la ville vivante). */
  lumieres: number;
  /** Ruines, fumées : la guerre des machines. */
  ruine: number;
  /** Hauteur du soleil (degrés) : la lumière raconte. */
  soleil: number;
  /** Azimut du soleil (degrés, 0 = devant l'avion). */
  azimut: number;
  /** Turbidité du ciel (2 = pur, 10 = brumeux). */
  trouble: number;
  /** Voitures volantes dans les couloirs aériens. */
  volants: number;
  /** Robots sur les trottoirs (yeux rouges si ruine). */
  robots: number;
  /** Passants sur planches volantes. */
  planches: number;
  /** Passants à pied (le présent). */
  pietons: number;
}

/** Monde par année (les années absentes sont interpolées). */
const MONDES: Record<number, Monde> = {
  2006: { desert: 1, ville: 0.08, hauteur: 9, vert: 0, solaire: 0, voitures: 0.25, route: 1, lumieres: 0.1, ruine: 0, soleil: 28, azimut: 50, trouble: 4.5, volants: 0, robots: 0, planches: 0, pietons: 0.6 },
  2008: { desert: 0.85, ville: 0.18, hauteur: 12, vert: 0.05, solaire: 0, voitures: 0.4, route: 1, lumieres: 0.15, ruine: 0, soleil: 32, azimut: 45, trouble: 4.2, volants: 0, robots: 0, planches: 0, pietons: 0.7 },
  2012: { desert: 0.55, ville: 0.38, hauteur: 22, vert: 0.15, solaire: 0, voitures: 0.6, route: 1, lumieres: 0.2, ruine: 0, soleil: 38, azimut: 40, trouble: 4, volants: 0, robots: 0, planches: 0, pietons: 0.8 },
  2016: { desert: 0.35, ville: 0.55, hauteur: 34, vert: 0.2, solaire: 0.05, voitures: 0.8, route: 1, lumieres: 0.25, ruine: 0, soleil: 42, azimut: 35, trouble: 3.8, volants: 0, robots: 0, planches: 0, pietons: 0.9 },
  2020: { desert: 0.25, ville: 0.62, hauteur: 42, vert: 0.25, solaire: 0.12, voitures: 0.75, route: 1, lumieres: 0.3, ruine: 0, soleil: 40, azimut: 30, trouble: 3.6, volants: 0, robots: 0, planches: 0, pietons: 0.5 },
  2024: { desert: 0.2, ville: 0.68, hauteur: 50, vert: 0.3, solaire: 0.2, voitures: 0.85, route: 1, lumieres: 0.35, ruine: 0, soleil: 36, azimut: 28, trouble: 3.4, volants: 0, robots: 0, planches: 0, pietons: 0.9 },
  2026: { desert: 0.15, ville: 0.6, hauteur: 48, vert: 0.4, solaire: 0.3, voitures: 0.7, route: 1, lumieres: 0.35, ruine: 0, soleil: 34, azimut: 25, trouble: 3, volants: 0, robots: 0.05, planches: 0, pietons: 1 },
  2030: { desert: 0.1, ville: 0.6, hauteur: 80, vert: 0.55, solaire: 0.45, voitures: 0.6, route: 1, lumieres: 0.4, ruine: 0, soleil: 48, azimut: 20, trouble: 2.4, volants: 0.15, robots: 0.3, planches: 0.25, pietons: 0.8 },
  2034: { desert: 0.05, ville: 0.62, hauteur: 110, vert: 0.65, solaire: 0.6, voitures: 0.5, route: 1, lumieres: 0.45, ruine: 0, soleil: 52, azimut: 15, trouble: 2.1, volants: 0.45, robots: 0.6, planches: 0.5, pietons: 0.6 },
  2036: { desert: 0.05, ville: 0.66, hauteur: 130, vert: 0.55, solaire: 0.55, voitures: 0.45, route: 1, lumieres: 0.5, ruine: 0, soleil: 30, azimut: 10, trouble: 2.6, volants: 0.6, robots: 0.9, planches: 0.6, pietons: 0.5 },
  2037: { desert: 0.05, ville: 0.6, hauteur: 130, vert: 0.6, solaire: 0.55, voitures: 0.3, route: 1, lumieres: 0.4, ruine: 0, soleil: 36, azimut: 10, trouble: 2.2, volants: 0.85, robots: 0.9, planches: 0.75, pietons: 0.5 },
  2039: { desert: 0.05, ville: 0.55, hauteur: 125, vert: 0.85, solaire: 0.5, voitures: 0, route: 0, lumieres: 0.4, ruine: 0, soleil: 26, azimut: 5, trouble: 2.2, volants: 1, robots: 0.8, planches: 1, pietons: 0.6 },
  2040: { desert: 0.05, ville: 0.5, hauteur: 90, vert: 0.15, solaire: 0.1, voitures: 0, route: 0.4, lumieres: 0, ruine: 0.9, soleil: -9, azimut: 0, trouble: 6, volants: 0, robots: 1, planches: 0, pietons: 0 },
  2041: { desert: 0.05, ville: 0.6, hauteur: 70, vert: 0.25, solaire: 0, voitures: 0, route: 0.6, lumieres: 0.8, ruine: 0.3, soleil: -6, azimut: -10, trouble: 5, volants: 0, robots: 0.4, planches: 0, pietons: 0.4 },
  2042: { desert: 0.1, ville: 0.35, hauteur: 60, vert: 0.4, solaire: 0, voitures: 0.3, route: 1, lumieres: 0.5, ruine: 0.2, soleil: 4, azimut: -30, trouble: 4, volants: 0.3, robots: 0.2, planches: 0.3, pietons: 0.6 },
  2043: { desert: 0.1, ville: 0.35, hauteur: 60, vert: 0.5, solaire: 0, voitures: 0, route: 0.5, lumieres: 0.5, ruine: 0.1, soleil: 2, azimut: -40, trouble: 4, volants: 0.3, robots: 0.2, planches: 0.4, pietons: 0.5 },
  2044: { desert: 0.05, ville: 0.3, hauteur: 110, vert: 0.9, solaire: 0.2, voitures: 0, route: 0, lumieres: 0.3, ruine: 0, soleil: 6, azimut: -60, trouble: 3, volants: 0.7, robots: 0.6, planches: 0.8, pietons: 0.8 },
  2046: { desert: 0.1, ville: 0.25, hauteur: 140, vert: 0.85, solaire: 0.3, voitures: 0, route: 0, lumieres: 0.2, ruine: 0, soleil: 12, azimut: -70, trouble: 2.6, volants: 0.9, robots: 0.6, planches: 0.9, pietons: 0.9 },
};

const CLES = Object.keys(MONDES)
  .map(Number)
  .sort((a, b) => a - b);

const lisse = (t: number) => t * t * (3 - 2 * t);

/** Monde d'une année quelconque (interpolation douce entre les années décrites). */
export function mondeDeAnnee(annee: number): Monde {
  if (annee <= CLES[0]) return MONDES[CLES[0]];
  if (annee >= CLES[CLES.length - 1]) return MONDES[CLES[CLES.length - 1]];
  let i = 0;
  while (CLES[i + 1] < annee) i++;
  const a = MONDES[CLES[i]];
  const b = MONDES[CLES[i + 1]];
  const t = lisse((annee - CLES[i]) / (CLES[i + 1] - CLES[i]));
  const out = {} as Monde;
  (Object.keys(a) as (keyof Monde)[]).forEach((k) => (out[k] = a[k] + (b[k] - a[k]) * t));
  return out;
}

/** Une étape du vol : une année survolée, ce que dit la banderole, la ligne affichée. */
export interface Etape {
  annee: number;
  /** Texte de la banderole (intitulé court de l'invention). */
  banderole: string;
  /** La ligne unique affichée sous la scène. */
  ligne: string;
  ciel: Ciel;
  /** Repère au sol (identifiant, voir scene/Reperes.tsx) ou null. */
  repere: string | null;
}

/** Monde au point de progression s (en étapes, réel), d'après les années des étapes. */
export function mondeEn(etapes: Etape[], s: number): Monde {
  const i = Math.max(0, Math.min(etapes.length - 1, Math.floor(s)));
  const j = Math.min(etapes.length - 1, i + 1);
  const f = Math.max(0, Math.min(1, s - i));
  return mondeDeAnnee(etapes[i].annee + (etapes[j].annee - etapes[i].annee) * f);
}
