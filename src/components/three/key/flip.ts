/**
 * Mathématiques du retournement (180° autour de l'axe horizontal X, passant par le milieu de la plaque).
 *  - la clé et le porte-clés tournent comme un seul corps, relevés juste assez pour ne jamais traverser la table ;
 *  - l'anneau les suit puis « retombe » : il passe progressivement de sa pose rigide à l'image miroir de sa pose
 *    de repos (le verso est le symétrique du recto par rapport au plan Z = 0).
 */
import * as THREE from "three";
import { KEY_T, MM } from "./data";
import type { KeyParts } from "./geometry";

/** Hauteur de l'axe de rotation : mi-épaisseur de la clé (m). */
export const PIVOT_Y = (KEY_T / 2) * MM;

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Part de l'anneau qui a « retombé » dans sa pose miroir (0 : suit les plaques, 1 : posé). */
export const ringSettle = (e: number) => THREE.MathUtils.smoothstep(e, 0.5, 0.98);

const STEPS = 96;

/** Hauteur dont il faut relever l'ensemble pour chaque avancement e ∈ [0, 1] (m). */
export function buildLiftTable(parts: KeyParts): Float32Array {
  const raw = new Float32Array(STEPS + 1);
  const plates = [parts.key.getAttribute("position").array as ArrayLike<number>, parts.tag.getAttribute("position").array as ArrayLike<number>];
  const A = parts.ringRecto;
  for (let k = 0; k <= STEPS; k++) {
    const e = k / STEPS;
    const th = Math.PI * e;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const w = ringSettle(e);
    let minY = Infinity;
    for (const arr of plates) {
      for (let i = 0; i < arr.length; i += 3) {
        const y = PIVOT_Y + (arr[i + 1] - PIVOT_Y) * c - arr[i + 2] * s;
        if (y < minY) minY = y;
      }
    }
    for (let i = 0; i < A.length; i += 3) {
      const yr = PIVOT_Y + (A[i + 1] - PIVOT_Y) * c - A[i + 2] * s;
      const y = yr * (1 - w) + A[i + 1] * w;
      if (y < minY) minY = y;
    }
    raw[k] = Math.max(0, -minY) + 0.0007 * Math.sin(th);
  }
  // lissage léger (le minimum change de sommet en cours de route)
  const out = new Float32Array(STEPS + 1);
  for (let k = 0; k <= STEPS; k++) {
    let sum = 0;
    let n = 0;
    for (let d = -3; d <= 3; d++) {
      const j = Math.min(STEPS, Math.max(0, k + d));
      sum += raw[j];
      n++;
    }
    out[k] = sum / n;
  }
  out[0] = 0;
  out[STEPS] = 0;
  return out;
}

export function liftAt(table: Float32Array, e: number): number {
  const f = THREE.MathUtils.clamp(e, 0, 1) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(f));
  return table[i] + (table[i + 1] - table[i]) * (f - i);
}

/** Met à jour les sommets de l'anneau pour l'avancement e (positions en m ; `out` a la taille de `parts.ringRecto`). */
export function poseRing(out: Float32Array, parts: KeyParts, e: number, lift: number) {
  const th = Math.PI * e;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const w = ringSettle(e);
  const A = parts.ringRecto;
  const B = parts.ringVerso;
  for (let i = 0; i < A.length; i += 3) {
    const dy = A[i + 1] - PIVOT_Y;
    const ry = PIVOT_Y + dy * c - A[i + 2] * s;
    const rz = dy * s + A[i + 2] * c;
    out[i] = A[i];
    out[i + 1] = ry * (1 - w) + B[i + 1] * w + lift;
    out[i + 2] = rz * (1 - w) + B[i + 2] * w;
  }
}
