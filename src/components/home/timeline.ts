/**
 * Chronologie du défilement de l'accueil (progression p ∈ [0,1] de la section épinglée).
 *
 *   0 ──── entrée (maquette qui tourne) ──┐ plongée par la porte verte
 *                                         ▼ P_FLASH : fondu de lumière, on change de monde
 *   0,30 voyage · 0,52 souvenir de 2046 (la pièce sur son socle) · 0,76 la question (orbite autour de la pièce)
 *   1 les salles (les arches du fond de la galerie)
 */

export const STOPS = [0, 0.3, 0.52, 0.76, 1] as const;

/** Progression du « seuil » : la caméra franchit la porte verte, la galerie prend le relais. */
export const P_FLASH = 0.2175;
const FLASH_IN = 0.045;
const FLASH_OUT = 0.05;

/** [plateau, fondu] du texte de chaque chapitre (en unités de progression, de part et d'autre du repère). */
const WINDOWS: ReadonlyArray<readonly [number, number]> = [
  [0.025, 0.05],
  [0.035, 0.055],
  [0.04, 0.06],
  [0.04, 0.06],
  [0.06, 0.07],
];

/** Progression amortie, écrite par la page (DOM) et lue par la scène 3D : texte et caméra restent synchronisés. */
export interface HomeDriver {
  pd: number;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Visibilité du texte du chapitre i (1 = plein, 0 = absent). */
export function chapterWeight(i: number, p: number): number {
  const [hold, fade] = WINDOWS[i];
  return 1 - smoothstep(hold, hold + fade, Math.abs(p - STOPS[i]));
}

/** Chapitre dominant (le repère le plus proche). */
export function nearestStop(p: number): number {
  let best = 0;
  for (let i = 1; i < STOPS.length; i++) if (Math.abs(p - STOPS[i]) < Math.abs(p - STOPS[best])) best = i;
  return best;
}

/** Intensité du fondu de lumière au franchissement de la porte (0 → 1 → 0). */
export function flashAmount(p: number): number {
  if (p <= P_FLASH) return smoothstep(P_FLASH - FLASH_IN, P_FLASH, p);
  return 1 - smoothstep(P_FLASH, P_FLASH + FLASH_OUT, p);
}

/**
 * Progression → paramètre u ∈ [0,1] le long d'un chemin de 2·(n−1)+1 clés (repères aux indices pairs,
 * clé intermédiaire entre deux repères). Entre deux repères, mouvement adouci ; `holds[i]` = demi-plateau
 * (en progression) où la caméra reste presque immobile autour du repère i.
 */
export function pathParam(p: number, anchors: readonly number[], holds: readonly number[]): number {
  const n = anchors.length;
  if (p <= anchors[0]) return 0;
  if (p >= anchors[n - 1]) return 1;
  let k = 0;
  while (k < n - 2 && p > anchors[k + 1]) k++;
  const a = anchors[k];
  const b = anchors[k + 1];
  const span = b - a;
  const t = (p - a) / span;
  const hs = Math.min(0.35, holds[k] / span);
  const he = Math.min(0.35, holds[k + 1] / span);
  const e = smoother(clamp01((t - hs) / (1 - hs - he)));
  return (k + e) / (n - 1);
}
