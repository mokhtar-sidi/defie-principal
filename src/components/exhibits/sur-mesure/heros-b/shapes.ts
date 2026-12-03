/**
 * Formes réutilisables des maquettes heros-B : socle de terrain circulaire (dessus en relief + tranche + dessous),
 * entretoises, parabole, hublots, demi-cylindres couchés.
 */
import * as THREE from "three";
import { type Assembly, facing, mul, segment, T, type V3 } from "./kit";

/* ───────────────────────── Socle de terrain circulaire ───────────────────────── */

export interface DiscSpec {
  R: number;
  /** Nombre d'anneaux concentriques du dessus. */
  rings: number;
  /** Nombre de segments de l'anneau extérieur (les anneaux intérieurs en ont proportionnellement moins). */
  segs: number;
  /** Hauteur du dessus (m) au point (x, z). */
  height: (x: number, z: number) => number;
}

/**
 * Dessus du socle : anneaux concentriques à densité à peu près constante (« fermeture éclair » entre anneaux
 * de tailles différentes), UV planaires u = 0,5 + x / 2R, v = 0,5 − z / 2R.
 */
export function discTop(s: DiscSpec): THREE.BufferGeometry {
  const { R, rings, segs, height } = s;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const counts: number[] = [];
  const starts: number[] = [];
  const push = (x: number, z: number) => {
    pos.push(x, height(x, z), z);
    uv.push(0.5 + x / (2 * R), 0.5 - z / (2 * R));
  };
  push(0, 0);
  let next = 1;
  for (let k = 1; k <= rings; k++) {
    const n = k === rings ? segs : Math.max(8, Math.round((segs * k) / rings));
    const r = k === rings ? R : (R * k) / rings;
    counts.push(n);
    starts.push(next);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      push(Math.cos(a) * r, Math.sin(a) * r);
    }
    next += n;
  }
  // éventail central
  for (let j = 0; j < counts[0]; j++) idx.push(0, starts[0] + ((j + 1) % counts[0]), starts[0] + j);
  // anneaux : on avance sur l'anneau intérieur (a) ou extérieur (b) selon l'angle suivant le plus proche
  for (let k = 0; k < rings - 1; k++) {
    const na = counts[k];
    const nb = counts[k + 1];
    const A = (i: number) => starts[k] + (i % na);
    const B = (j: number) => starts[k + 1] + (j % nb);
    let i = 0;
    let j = 0;
    while (i < na || j < nb) {
      const ta = (i + 1) / na;
      const tb = (j + 1) / nb;
      if (j >= nb || (i < na && ta < tb)) {
        idx.push(A(i), A(i + 1), B(j));
        i++;
      } else {
        idx.push(A(i), B(j + 1), B(j));
        j++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tranche du socle (de y = 0 au bord du dessus) : u = tour, v = 0 au pied → 1 à la surface (strates parallèles au sol). */
export function discSide(s: DiscSpec): THREE.BufferGeometry {
  const { R, segs, height } = s;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= segs; j++) {
    const a = ((j % segs) / segs) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const x = c * R;
    const z = sn * R;
    pos.push(x, 0, z, x, height(x, z), z);
    nor.push(c, 0, sn, c, 0, sn);
    uv.push(j / segs, 0, j / segs, 1);
  }
  for (let j = 0; j < segs; j++) {
    const b0 = j * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    idx.push(b0, t0, b1, t0, t1, b1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Ajoute le socle complet (dessus, tranche, dessous) à un assemblage. */
export function addDisc<K extends string>(asm: Assembly<K>, s: DiscSpec, keys: { top: K; side: K; bottom: K }): void {
  asm.add(keys.top, discTop(s), { edges: 80 });
  asm.add(keys.side, discSide(s), { edges: false });
  asm.add(keys.bottom, new THREE.CircleGeometry(s.R, s.segs), { r: [Math.PI / 2, 0, 0] });
}

/* ───────────────────────── Pièces mécaniques ───────────────────────── */

/** Entretoise cylindrique de a à b. */
export function strut<K extends string>(asm: Assembly<K>, key: K, a: V3, b: V3, r: number, segs = 10, edges: number | false = 40): void {
  const { m, len } = segment(a, b);
  asm.add(key, new THREE.CylinderGeometry(r, r, len, segs, 1, false), { m, edges });
}

/** Matrice qui envoie l'axe +Y local vers `dir`, au point p. */
export function aimY(p: V3, dir: V3): THREE.Matrix4 {
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(1, 1, 1));
}

/** Parabole à coque épaisse, d'axe +Y, ouverte vers le haut, sommet à l'origine (rayon a, flèche depth). */
export function dishGeometry(a: number, depth: number, thick: number, n = 4, segs = 24): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const eps = a * 0.03;
  for (let i = 0; i <= n; i++) {
    const r = eps + (a - eps) * (i / n);
    pts.push(new THREE.Vector2(r, depth * (r / a) ** 2 - thick));
  }
  for (let i = n; i >= 0; i--) {
    const r = eps + (a - eps) * (i / n);
    pts.push(new THREE.Vector2(r, depth * (r / a) ** 2));
  }
  return new THREE.LatheGeometry(pts, segs);
}

/** Hublot : cadre annulaire (`frame`) + verre lumineux (`glass`), face +Z de la matrice `m`, légèrement décollé. */
export function porthole<K extends string>(asm: Assembly<K>, frame: K, glass: K, m: THREE.Matrix4, r: number): void {
  asm.add(frame, new THREE.RingGeometry(r * 0.7, r, 16, 1), { m: mul(m, T([0, 0, 0.0016])) });
  asm.add(glass, new THREE.CircleGeometry(r * 0.7, 16), { m: mul(m, T([0, 0, 0.0014])), edges: false });
}

/** Hublot posé sur un point `p` d'une surface de normale `n` (repère du parent `parent`). */
export function portholeAt<K extends string>(asm: Assembly<K>, frame: K, glass: K, parent: THREE.Matrix4, p: V3, n: V3, r: number): void {
  porthole(asm, frame, glass, mul(parent, facing(p, n)), r);
}

/**
 * Demi-cylindre couché d'axe X (longueur L, rayon r), voûte vers +Y, posé sur y = 0, extrémités fermées.
 * Le dessous (au sol) reste ouvert.
 */
export function halfCylinderGeometry(L: number, r: number, segs = 24): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, L, segs, 1, false, Math.PI, Math.PI);
  g.rotateZ(-Math.PI / 2);
  return g;
}
