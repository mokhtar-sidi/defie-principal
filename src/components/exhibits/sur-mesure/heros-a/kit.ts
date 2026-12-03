/**
 * Boîte à outils des modèles sur mesure de l'agent heros-A (Curiosity, Falcon 9).
 *  - géométries construites en mètres RÉELS (le composant applique l'échelle de maquette), fusionnées par matériau ;
 *  - matériaux « maquette de musée » : ivoire mat, blanc cassé, anthracite, quelques touches de laiton ;
 *  - textures canvas procédurales (aucune ressource réseau).
 * Rien n'est créé au chargement du module : `once()` construit à la première demande, pendant le rendu du Canvas (client).
 * Les géométries et textures sont partagées entre montages ; les MATÉRIAUX sont propres à chaque instance
 * (la salle assombrit les matériaux d'une pièce : deux pièces ne doivent pas en partager).
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

/** Encre des arêtes (même valeur que la maquette du musée). */
export const INK = "#14141b";

export const TINTS = {
  ivory: "#ebe4d2",
  bone: "#d9d1bd",
  anthracite: "#2f3036",
  graphite: "#45464d",
  brass: "#b48a44",
  glass: "#121217",
} as const;

/** Valeur calculée une seule fois, à la première demande. */
export function once<T>(make: () => T): () => T {
  let done = false;
  let value: T;
  return () => {
    if (!done) {
      value = make();
      done = true;
    }
    return value;
  };
}

/* ───────────── transformations ───────────── */

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const Y_UP = new THREE.Vector3(0, 1, 0);

/** Échelle, puis rotation (Euler XYZ, radians), puis translation, appliquées à la géométrie (renvoyée). */
export function put<G extends THREE.BufferGeometry>(g: G, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]): G {
  _m.compose(_p.set(p[0], p[1], p[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2]));
  g.applyMatrix4(_m);
  return g;
}

/** Applique une matrice à une liste de géométries (renvoyée). */
export function xform(list: THREE.BufferGeometry[], m: THREE.Matrix4): THREE.BufferGeometry[] {
  for (const g of list) g.applyMatrix4(m);
  return list;
}

/** Repère orthonormé direct dont l'axe Y local suit `dir`, posé en `at`. */
export function frameAlong(dir: THREE.Vector3, at: V3 | THREE.Vector3, spin = 0): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromUnitVectors(Y_UP, dir.clone().normalize());
  if (spin) q.multiply(new THREE.Quaternion().setFromAxisAngle(Y_UP, spin));
  const p = Array.isArray(at) ? new THREE.Vector3(at[0], at[1], at[2]) : at;
  return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
}

/* ───────────── fusion ───────────── */

/** Fusionne des géométries (position / normal / uv) en une seule, non indexée. */
export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const parts = list.map((g) => {
    const x = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(x.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") x.deleteAttribute(k);
    if (!x.attributes.normal) x.computeVertexNormals();
    if (!x.attributes.uv) x.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
    x.clearGroups();
    return x;
  });
  const m = mergeGeometries(parts, false);
  if (!m) throw new Error("heros-A : fusion de géométries impossible");
  m.computeBoundingBox();
  m.computeBoundingSphere();
  return m;
}

/* ───────────── primitives ───────────── */

/** Boîte centrée en p. */
export const box = (w: number, h: number, d: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) => put(new THREE.BoxGeometry(w, h, d), p, r);

/** Cylindre d'axe Y centré en p (rayon haut, rayon bas). */
export const cyl = (rt: number, rb: number, h: number, seg: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], open = false) =>
  put(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), p, r);

/** Cylindre (ou tronc de cône) tendu de a (rayon ra) vers b (rayon rb). */
export function rod(a: V3, b: V3, ra: number, seg = 8, rb = ra, open = false): THREE.BufferGeometry {
  const A = new THREE.Vector3(a[0], a[1], a[2]);
  const d = new THREE.Vector3(b[0], b[1], b[2]).sub(A);
  const len = d.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, seg, 1, open);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y_UP, d.normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}

/** Boîte aux arêtes chanfreinées (chanfrein c), centrée en p : la forme est dans XY, l'épaisseur d suit Z. */
export function chamferBox(w: number, h: number, d: number, c: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]): THREE.BufferGeometry {
  const hw = w / 2 - c;
  const hh = h / 2 - c;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, steps: 1, curveSegments: 1 });
  g.translate(0, 0, -(d - 2 * c) / 2);
  return put(g, p, r);
}

/**
 * Révolution d'un profil [rayon, hauteur] autour de Y. `crisp` : chaque segment du profil garde ses propres normales
 * (arêtes vives, lisibles par le trait) ; sinon normales lissées le long du profil (tuyère, dôme).
 */
export function lathe(profile: [number, number][], seg: number, crisp = true): THREE.BufferGeometry {
  if (!crisp) return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i];
    const [r1, y1] = profile[i + 1];
    parts.push(new THREE.LatheGeometry([new THREE.Vector2(r0, y0), new THREE.Vector2(r1, y1)], seg));
  }
  return merge(parts);
}

/**
 * Poutre effilée de a vers b : section rectangulaire w0 × t0 en a, w1 × t1 en b.
 * `side` donne la direction de la largeur (projetée perpendiculairement à l'axe). Faces planes.
 */
export function beam(a: V3, b: V3, w0: number, t0: number, w1: number, t1: number, side: V3): THREE.BufferGeometry {
  const A = new THREE.Vector3(a[0], a[1], a[2]);
  const B = new THREE.Vector3(b[0], b[1], b[2]);
  const u = B.clone().sub(A).normalize();
  const v = new THREE.Vector3(side[0], side[1], side[2]);
  v.addScaledVector(u, -v.dot(u)).normalize();
  const n = new THREE.Vector3().crossVectors(u, v);
  const g = new THREE.BoxGeometry(1, 1, 1);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const P = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = pos.getY(i) + 0.5;
    const z = pos.getZ(i);
    const w = w0 + (w1 - w0) * t;
    const th = t0 + (t1 - t0) * t;
    P.copy(A).lerp(B, t).addScaledVector(v, x * w).addScaledVector(n, z * th);
    pos.setXYZ(i, P.x, P.y, P.z);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Prisme extrudé d'un contour 2D (plan XY), épaisseur d le long de +Z à partir de z = z0. */
export function prism(points: [number, number][], d: number, z0 = 0): THREE.BufferGeometry {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, steps: 1, curveSegments: 1 });
  g.translate(0, 0, z0);
  return g;
}

/* ───────────── hasard déterministe, textures ───────────── */

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Texture dessinée dans un canvas 2D (sRGB par défaut). */
export function canvasTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("heros-A : canvas 2D indisponible");
  paint(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/* ───────────── matériaux (un jeu par instance) ───────────── */

export interface Palette {
  ivory: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  anthracite: THREE.MeshStandardMaterial;
  graphite: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
}

/**
 * Recul de profondeur des faces qui portent un trait : sans lui, les arêtes dessinées « se battent » avec les faces
 * et apparaissent en pointillés.
 */
export const BEHIND_LINES = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 } as const;

/** Matériaux mats de maquette. Le laiton reste lisible même sans carte d'environnement (métal partiel). */
export function makePalette(): Palette {
  return {
    ivory: new THREE.MeshStandardMaterial({ color: TINTS.ivory, roughness: 0.82, metalness: 0, ...BEHIND_LINES }),
    bone: new THREE.MeshStandardMaterial({ color: TINTS.bone, roughness: 0.85, metalness: 0, ...BEHIND_LINES }),
    anthracite: new THREE.MeshStandardMaterial({ color: TINTS.anthracite, roughness: 0.74, metalness: 0.12 }),
    graphite: new THREE.MeshStandardMaterial({ color: TINTS.graphite, roughness: 0.6, metalness: 0.3 }),
    brass: new THREE.MeshStandardMaterial({ color: TINTS.brass, roughness: 0.36, metalness: 0.7, envMapIntensity: 1.2 }),
    glass: new THREE.MeshStandardMaterial({ color: TINTS.glass, roughness: 0.12, metalness: 0.5 }),
  };
}

/** Crée un jeu de matériaux pour ce montage et le libère au démontage. */
export function useMaterials<T extends object>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mats = useMemo(make, []);
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) (m as THREE.Material).dispose?.();
    },
    [mats],
  );
  return mats;
}
