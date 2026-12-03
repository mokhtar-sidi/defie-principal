/**
 * Aile volante du « Cartographe » (2042, imaginé) : plan en flèche, bosse centrale, dièdre léger, vrillage négatif,
 * bord de fuite légèrement relevé (profil auto-stable), ailerons de bout d'aile fondus dans l'extrados.
 * Repère : x = envergure, y = haut, z = vers le nez ; origine au milieu de la corde d'emplanture.
 */
import * as THREE from "three";
import { yFoil, type Foil } from "../shared/airfoil";
import { loft, smoothstep, type Station } from "./loft";

export const HALF = 0.7;
export const C_ROOT = 0.34;
export const C_TIP = 0.105;
export const Z_NOSE = 0.17;
const SWEEP = Math.tan((30 * Math.PI) / 180);
const ROUND = 0.07;

/** Domaine de projection des textures (vue de dessus), en m. */
export const PLAN = { x0: -0.72, x1: 0.72, z0: -0.31, z1: 0.19 };

/** Corde en fonction de l'envergure absolue a. */
export const chordAt = (a: number) => C_ROOT + (C_TIP - C_ROOT) * Math.pow(Math.min(1, a / HALF), 1.15);
/** z du bord d'attaque (arrondi au nez pour éviter l'angle vif). */
export const zLE = (a: number) => Z_NOSE - SWEEP * (Math.sqrt(a * a + ROUND * ROUND) - ROUND);
export const dihedral = (a: number) => 0.035 * (a / HALF) ** 2;
const washout = (a: number) => ((3 * Math.PI) / 180) * (a / HALF);

const FOIL: Foil = { m: 0.016, p: 0.38, t: 0.125 };
const HUMP = 0.024;
const thick = (a: number) => FOIL.t - 0.035 * Math.pow(a / HALF, 1.2);
const bell = (c: number) => Math.pow(Math.sin(Math.PI * Math.pow(c, 0.78)), 1.6);

/** Profil de l'aile volante : NACA cambré, bord de fuite relevé, bosse d'équipement sur l'extrados au centre. */
const wingFoil = (c: number, side: 1 | -1, s: number) => {
  const a = s * HALF;
  let y = yFoil(c, side, { ...FOIL, t: thick(a) });
  y += 0.022 * Math.pow(Math.max(0, (c - 0.62) / 0.38), 2);
  if (side === 1) y += (HUMP * Math.exp(-((a / 0.1) ** 2)) * bell(c)) / chordAt(a);
  return y;
};

/** Altitude réelle (m) de la surface à l'envergure absolue a et à la fraction de corde c (dièdre et profil compris). */
export function surfaceY(a: number, c: number, side: 1 | -1 = 1): number {
  return dihedral(a) + wingFoil(c, side, a / HALF) * chordAt(a);
}

export function buildWing(): THREE.BufferGeometry {
  const N = 49;
  const st: Station[] = [];
  for (let i = 0; i < N; i++) {
    const X = -HALF + (2 * HALF * i) / (N - 1);
    const a = Math.abs(X);
    const w = washout(a);
    st.push({
      P: new THREE.Vector3(X, dihedral(a), zLE(a)),
      cdir: new THREE.Vector3(0, Math.sin(w), -Math.cos(w)),
      udir: new THREE.Vector3(0, Math.cos(w), Math.sin(w)),
      chord: chordAt(a),
      s: a / HALF,
    });
  }
  const du = PLAN.x1 - PLAN.x0;
  const dv = PLAN.z1 - PLAN.z0;
  return loft(st, wingFoil, {
    nc: 18,
    uv: (p) => [(p.x - PLAN.x0) / du, (p.z - PLAN.z0) / dv],
  });
}

const sym: Foil = { m: 0, p: 0.4, t: 0.1 };
const winFoil = (c: number, side: 1 | -1) => yFoil(c, side, sym);

/** Aileron de bout d'aile (sg = +1 droite, −1 gauche) : se relève en courbe de raccordement, légèrement incliné vers l'extérieur et en flèche. */
export function buildWinglet(sg: 1 | -1): THREE.BufferGeometry {
  const K = 11;
  const L = 0.098;
  const cant = (9 * Math.PI) / 180;
  const phiMax = Math.PI / 2 - cant;
  const a = HALF - 0.004;
  const start = new THREE.Vector3(sg * a, dihedral(HALF) + 0.0, zLE(HALF));
  const st: Station[] = [];
  const cur = start.clone();
  const dl = L / (K - 1);
  let h = 0;
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1);
    const phi = phiMax * smoothstep(0, 0.5, t);
    const s = new THREE.Vector3(sg * Math.cos(phi), Math.sin(phi), 0);
    const u = new THREE.Vector3(sg * Math.sin(phi), -Math.cos(phi), 0);
    st.push({
      P: new THREE.Vector3(cur.x, cur.y, cur.z - 0.6 * h),
      cdir: new THREE.Vector3(0, 0, -1),
      udir: u,
      chord: 0.103 - 0.06 * t,
      s: t,
    });
    cur.addScaledVector(s, dl);
    h += dl * Math.sin(phi);
  }
  return loft(st, winFoil, { nc: 9, uv: () => [0, 0] });
}
