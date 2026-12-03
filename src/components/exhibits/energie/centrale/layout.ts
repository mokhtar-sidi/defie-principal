/**
 * Plan de la maquette de la centrale Cheikh Zayed (repère : x à droite, z vers le visiteur, y vers le haut).
 * Origine = centre de la base ; y = 0 = dessus du socle d'exposition. 1 unité = 1 m (maquette ≈ 0,90 × 0,60 m).
 */
import { makeNoise, smooth, type Noise } from "../shared/tex";

export const SLAB = { w: 0.9, d: 0.6, h: 0.026 };
/** Plateau de sable, à l'intérieur du liseré de laiton. */
export const TRAY = { w: 0.868, d: 0.568 };
export const RIM = { bw: 0.0045, top: 0.0312 };
export const GROUND_Y = 0.0274;

/** Module photovoltaïque (maquette, volontairement surdimensionné pour rester lisible). */
export const MOD = { w: 0.036, l: 0.056, t: 0.0034, gx: 0.0016, lift: 0.0085 };
export const TILT = (24 * Math.PI) / 180;
export const ARRAY = { cols: 14, rows: 5, pitchZ: 0.0745, x0: -0.378, z0: -0.158 };
export const PITCH_X = MOD.w + MOD.gx;

/** Clôture (rectangle) autour du site. */
export const FENCE = { x0: -0.404, x1: 0.404, z0: -0.238, z1: 0.216, h: 0.024 };

/** Bâtiment technique (centre au sol). */
export const BUILD = { x: 0.292, z: -0.176, w: 0.118, d: 0.074, h: 0.06 };

/** Poste de transformation (devant le bâtiment, à droite) et poteau de la ligne. */
export const TRANSFO = { x: 0.352, z: -0.104, w: 0.054, d: 0.036 };
export const POLE = { x: 0.397, z: -0.214, h: 0.082 };

/** Piste de service (polyligne, repère mètres) : de l'entrée de la clôture à la porte du bâtiment. */
export const TRACK: [number, number][] = [
  [0.06, 0.298],
  [0.06, 0.232],
  [0.072, 0.205],
  [0.17, 0.19],
  [0.248, 0.166],
  [0.27, 0.07],
  [0.268, -0.06],
  [0.266, -0.122],
];

let _noise: Noise | null = null;
const noise = () => (_noise ??= makeNoise(5));

/** Hauteur du sable : plat dans l'enceinte, dunes douces vers le bord du plateau. */
export function groundY(x: number, z: number): number {
  const ox = Math.max(0, Math.abs(x) - FENCE.x1) / (TRAY.w / 2 - FENCE.x1);
  const oz = Math.max(0, z > 0 ? z - FENCE.z1 : -(z - FENCE.z0)) / (TRAY.d / 2 - FENCE.z1);
  const edge = smooth(0, 1, Math.max(ox, oz * 0.8));
  const n = noise().fbm(x * 5 + 2.1, z * 5 + 8.4, 3) - 0.5;
  const swell = noise().fbm(x * 14 + 31, z * 14 + 4, 2) - 0.5;
  return GROUND_Y + edge * (0.0016 + 0.0034 * n + 0.0012 * swell) + (1 - edge) * 0.0006 * n;
}

/** Centres des modules de la grande nappe : [x, z] au sol, rangée par rangée. */
export function arrayModules(): { x: number; z: number; row: number; col: number }[] {
  const out: { x: number; z: number; row: number; col: number }[] = [];
  for (let r = 0; r < ARRAY.rows; r++) {
    for (let c = 0; c < ARRAY.cols; c++) {
      out.push({ x: ARRAY.x0 + c * PITCH_X + MOD.w / 2, z: ARRAY.z0 + r * ARRAY.pitchZ, row: r, col: c });
    }
  }
  return out;
}

export const ARRAY_X1 = ARRAY.x0 + (ARRAY.cols - 1) * PITCH_X + MOD.w;
export const ARRAY_XC = (ARRAY.x0 + ARRAY_X1) / 2;
export const ARRAY_LEN = ARRAY_X1 - ARRAY.x0;

/** Empreinte au sol d'une table inclinée (demi-profondeur horizontale). */
export const TABLE_HALF_Z = (MOD.l / 2) * Math.cos(TILT) + 0.002;

/** Palmiers et acacias : [x, z, échelle, rotation, type]. */
export const PALMS: { x: number; z: number; s: number; rot: number; lean: number }[] = [
  { x: -0.412, z: -0.205, s: 1.0, rot: 0.4, lean: 0.14 },
  { x: -0.392, z: -0.258, s: 0.82, rot: 2.1, lean: -0.1 },
  { x: 0.412, z: 0.194, s: 0.72, rot: 4.1, lean: -0.12 },
  { x: -0.418, z: 0.23, s: 0.64, rot: 5.2, lean: 0.1 },
];
export const ACACIAS: { x: number; z: number; s: number; rot: number }[] = [
  { x: 0.2, z: 0.262, s: 1.0, rot: 0.8 },
  { x: -0.2, z: 0.255, s: 0.78, rot: 2.6 },
  { x: 0.43, z: -0.1, s: 0.72, rot: 4.4 },
];
