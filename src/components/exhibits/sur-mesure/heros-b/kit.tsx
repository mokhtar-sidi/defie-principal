"use client";

/**
 * Boîte à outils des maquettes de l'agent heros-B (atterrisseur Vikram, base lunaire 2046).
 *  - `Assembly` : on empile des géométries transformées, rangées par matériau, puis on les fusionne en quelques
 *    maillages (peu d'appels de dessin : utile en WebGL logiciel et dans la galerie de l'accueil). Les arêtes à
 *    l'encre sont calculées en même temps (EdgesGeometry, l'équivalent fusionné de drei <Edges>) et rendues en
 *    UN seul LineSegments par groupe rigide ;
 *  - `AssemblyView` : rend un assemblage (castShadow / receiveShadow) ;
 *  - matrices, PRNG, bruit de valeur périodique, matériaux de base.
 * Tout est procédural : aucun asset réseau. Les ressources sont mises en cache au niveau du module
 * (créées au premier rendu côté client, partagées par toutes les scènes) : R3F ne les libère pas (dispose={null}).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Encre des arêtes (règle « dessiné au trait »). */
export const INK = "#14141b";

export type V3 = readonly [number, number, number];

/* ───────────────────────── PRNG, bruit ───────────────────────── */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Noise2 {
  /** Bruit de valeur lissé dans [0, 1], périodique de période `period` cellules. */
  n(x: number, y: number): number;
  /** Somme fractale normalisée dans [0, 1]. */
  fbm(x: number, y: number, octaves?: number): number;
}

export function makeNoise(seed: number, period = 64): Noise2 {
  const r = mulberry32(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const sm = (t: number) => t * t * (3 - 2 * t);
  const wrap = (i: number) => ((i % period) + period) % period;
  const n = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = sm(x - xi);
    const yf = sm(y - yi);
    const x0 = wrap(xi);
    const x1 = wrap(xi + 1);
    const y0 = wrap(yi);
    const y1 = wrap(yi + 1);
    const a = g[y0 * period + x0];
    const b = g[y0 * period + x1];
    const c = g[y1 * period + x0];
    const d = g[y1 * period + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (x: number, y: number, octaves = 4) => {
    let amp = 1;
    let sum = 0;
    let norm = 0;
    let f = 1;
    for (let o = 0; o < octaves; o++) {
      sum += amp * n(x * f, y * f);
      norm += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / norm;
  };
  return { n, fbm };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Mémorise le résultat d'une fabrique (ressources partagées, créées à la première demande). */
export function once<T>(make: () => T): () => T {
  let v: T | undefined;
  let done = false;
  return () => {
    if (!done) {
      v = make();
      done = true;
    }
    return v as T;
  };
}

/* ───────────────────────── Matrices ───────────────────────── */

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Matrice position / rotation (Euler XYZ, radians) / échelle. */
export function T(p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1): THREE.Matrix4 {
  _e.set(r[0], r[1], r[2]);
  _q.setFromEuler(_e);
  if (typeof s === "number") _s.set(s, s, s);
  else _s.set(s[0], s[1], s[2]);
  _p.set(p[0], p[1], p[2]);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

/** Produit de matrices, de gauche à droite (parent d'abord). */
export function mul(...ms: THREE.Matrix4[]): THREE.Matrix4 {
  const out = new THREE.Matrix4();
  for (const m of ms) out.multiply(m);
  return out;
}

/** Matrice qui pose un cylindre d'axe Y, centré, de hauteur `len`, sur le segment a → b. */
export function segment(a: V3, b: V3): { m: THREE.Matrix4; len: number } {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = va.add(vb).multiplyScalar(0.5);
  return { m: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)), len };
}

/** Matrice qui oriente l'axe +Z local vers la direction `dir` (pour un disque, un hublot, une parabole…). */
export function facing(p: V3, dir: V3): THREE.Matrix4 {
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
  return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(1, 1, 1));
}

/* ───────────────────────── Assemblage fusionné + arêtes à l'encre ───────────────────────── */

export interface PartOpts {
  /** Matrice explicite (prioritaire sur p / r / s). */
  m?: THREE.Matrix4;
  p?: V3;
  r?: V3;
  s?: number | V3;
  /** Seuil (degrés) des arêtes à l'encre ; false : aucune. Défaut : celui de l'assemblage. */
  edges?: number | false;
}

export interface Built<K extends string> {
  meshes: { key: K; geometry: THREE.BufferGeometry }[];
  edges: THREE.BufferGeometry | null;
  triangles: number;
}

export class Assembly<K extends string> {
  private parts = new Map<K, THREE.BufferGeometry[]>();
  private lines: ArrayLike<number>[] = [];

  constructor(private readonly edgeDeg = 30) {}

  /** Ajoute une géométrie (copiée : la source peut resservir) transformée, sous la clé de matériau `key`. */
  add(key: K, source: THREE.BufferGeometry, o: PartOpts = {}): this {
    const g = source.index ? source.toNonIndexed() : source.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "uv") g.deleteAttribute(name);
    }
    g.morphAttributes = {};
    g.clearGroups();
    g.applyMatrix4(o.m ?? T(o.p, o.r, o.s));
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    if (!g.getAttribute("uv")) {
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    }
    const thr = o.edges ?? this.edgeDeg;
    if (thr !== false) {
      const eg = new THREE.EdgesGeometry(g, thr);
      this.lines.push(eg.getAttribute("position").array);
      eg.dispose();
    }
    let list = this.parts.get(key);
    if (!list) {
      list = [];
      this.parts.set(key, list);
    }
    list.push(g);
    return this;
  }

  /** Trait d'encre libre (polyligne). */
  polyline(points: V3[], closed = false): this {
    const arr: number[] = [];
    const n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = points[i];
      const b = points[(i + 1) % n];
      arr.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    this.lines.push(arr);
    return this;
  }

  build(): Built<K> {
    const meshes: Built<K>["meshes"] = [];
    let triangles = 0;
    for (const [key, list] of this.parts) {
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!merged) throw new Error(`[heros-b] fusion impossible pour « ${key} »`);
      if (merged !== list[0]) for (const g of list) g.dispose();
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      triangles += merged.getAttribute("position").count / 3;
      meshes.push({ key, geometry: merged });
    }
    let edges: THREE.BufferGeometry | null = null;
    const total = this.lines.reduce((n, a) => n + a.length, 0);
    if (total > 0) {
      const arr = new Float32Array(total);
      let off = 0;
      for (const a of this.lines) {
        arr.set(a, off);
        off += a.length;
      }
      edges = new THREE.BufferGeometry();
      edges.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      edges.computeBoundingSphere();
    }
    this.parts.clear();
    this.lines = [];
    return { meshes, edges, triangles };
  }
}

const noRaycast = () => null;

/** Rend un assemblage : un maillage par matériau + un trait d'encre. */
export function AssemblyView<K extends string>({
  built,
  materials,
  ink,
  noCast,
}: {
  built: Built<K>;
  materials: Record<K, THREE.Material>;
  ink: THREE.Material;
  /** Clés qui ne projettent pas d'ombre (hublots lumineux, par exemple). */
  noCast?: readonly K[];
}) {
  return (
    <>
      {built.meshes.map(({ key, geometry }) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials[key]}
          castShadow={!noCast?.includes(key)}
          receiveShadow
          dispose={null}
        />
      ))}
      {built.edges && <lineSegments geometry={built.edges} material={ink} raycast={noRaycast} dispose={null} />}
    </>
  );
}

/* ───────────────────────── Matériaux ───────────────────────── */

/**
 * Matériau mat de maquette. Le décalage de polygone recule légèrement les faces : les traits d'encre posés sur
 * leurs arêtes passent devant sans scintiller.
 */
export function matte(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    roughness: 0.85,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    ...params,
  });
}

/** Trait d'encre de l'ancien style « maquette dessinée ». Rendu réaliste de la frise : trait invisible. */
export function inkMaterial(opacity = 0.42): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity, depthWrite: false, visible: false });
}

/** Palette commune des deux maquettes (mêmes teintes que le reste du musée). */
export const TEINTES = {
  ivoire: "#ede5d3",
  alu: "#c9c6be",
  anthracite: "#2b2b32",
  laiton: "#c79d48",
  feuille: "#d3aa52",
  regolithe: "#bdb9b0",
  roche: "#9c988f",
} as const;
