/**
 * Outils de dessin « maquette au trait » : faces ombrées sans lumière (couleurs de sommets cuites),
 * arêtes d'architecte (EdgesGeometry), assemblage de plusieurs solides en une seule géométrie.
 * Aucun asset, aucune lumière : MeshBasicMaterial partout → rendu identique dans toutes les scènes.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pt } from "../layout";

export const INK = "#14141b";
export const BRASS_LINE = "#a97f35";
export const INDIGO_LINE = "#2a2b5c";

const LIGHT = new THREE.Vector3(-0.42, 1, 0.5).normalize();
const WHITE = new THREE.Color("#ffffff");

/**
 * Cuit couleur × ombrage doux (par face) dans les couleurs de sommets.
 * `smooth` garde les normales de la géométrie (surfaces courbes) ; `twoSided` éclaire les deux côtés de la face.
 */
export function bake(src: THREE.BufferGeometry, color: THREE.ColorRepresentation = WHITE, strength = 0.22, opts: { smooth?: boolean; twoSided?: boolean } = {}): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
  g.clearGroups();
  if (!opts.smooth || !g.hasAttribute("normal")) g.computeVertexNormals();
  const n = g.getAttribute("normal");
  const c = new THREE.Color(color);
  const col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    let d = n.getX(i) * LIGHT.x + n.getY(i) * LIGHT.y + n.getZ(i) * LIGHT.z;
    d = opts.twoSided ? Math.abs(d) : Math.max(0, d);
    const k = 1 - strength + strength * d;
    col[i * 3] = c.r * k;
    col[i * 3 + 1] = c.g * k;
    col[i * 3 + 2] = c.b * k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Collecte faces (ombrées, colorées) et arêtes de plusieurs solides, puis les fusionne. */
export class Drawing {
  private faces: THREE.BufferGeometry[] = [];
  private lines: Float32Array[] = [];

  /** Ajoute un solide : face ombrée + arêtes (seuil en degrés, `false` = pas d'arêtes). */
  solid(geo: THREE.BufferGeometry, opts: { color?: THREE.ColorRepresentation; threshold?: number | false; strength?: number; smooth?: boolean; twoSided?: boolean } = {}) {
    const { color = WHITE, threshold = 30, strength = 0.22, smooth, twoSided } = opts;
    if (threshold !== false) {
      const e = new THREE.EdgesGeometry(geo, threshold);
      this.lines.push(e.getAttribute("position").array as Float32Array);
      e.dispose();
    }
    this.faces.push(bake(geo, color, strength, { smooth, twoSided }));
    return this;
  }

  /** Arêtes seules (sans face). */
  edges(geo: THREE.BufferGeometry, threshold = 30) {
    const e = new THREE.EdgesGeometry(geo, threshold);
    this.lines.push(e.getAttribute("position").array as Float32Array);
    e.dispose();
    return this;
  }

  /** Segments libres : liste de paires de points [x,y,z]. */
  segments(pts: readonly (readonly [number, number, number])[]) {
    const a = new Float32Array(pts.length * 3);
    pts.forEach((p, i) => a.set(p, i * 3));
    this.lines.push(a);
    return this;
  }

  /** Polyligne (points consécutifs reliés ; `close` pour refermer). */
  polyline(pts: readonly (readonly [number, number, number])[], close = false) {
    const seg: (readonly [number, number, number])[] = [];
    for (let i = 0; i < pts.length - 1; i++) seg.push(pts[i], pts[i + 1]);
    if (close && pts.length > 2) seg.push(pts[pts.length - 1], pts[0]);
    return this.segments(seg);
  }

  get hasFaces() {
    return this.faces.length > 0;
  }

  faceGeometry(): THREE.BufferGeometry | null {
    if (!this.faces.length) return null;
    const m = mergeGeometries(this.faces, false);
    this.faces.forEach((g) => g.dispose());
    this.faces = [];
    return m;
  }

  lineGeometry(): THREE.BufferGeometry | null {
    if (!this.lines.length) return null;
    const total = this.lines.reduce((s, a) => s + a.length, 0);
    const all = new Float32Array(total);
    let o = 0;
    for (const a of this.lines) {
      all.set(a, o);
      o += a.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(all, 3));
    return g;
  }
}

/* ───────────── géométries de base ───────────── */

/** Prisme d'un polygone (x, z) entre deux hauteurs. */
export function prism(points: readonly Pt[], y0: number, y1: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** Boîte centrée en (x, y, z) avec rotations facultatives (ordre XYZ). */
export function box(w: number, h: number, d: number, pos: readonly [number, number, number] = [0, 0, 0], rot: readonly [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rot[0] || rot[1] || rot[2]) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
  g.translate(pos[0], pos[1], pos[2]);
  return g;
}

/** Cylindre d'axe Y (par défaut) ; `axis` « x » ou « z » pour le coucher. */
export function cyl(rTop: number, rBot: number, h: number, seg: number, pos: readonly [number, number, number] = [0, 0, 0], axis: "x" | "y" | "z" = "y"): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  g.translate(pos[0], pos[1], pos[2]);
  return g;
}

/** Triangles libres (liste plate x,y,z ×3) → géométrie non indexée. */
export function tris(values: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(values, 3));
  return g;
}

/** Quadrilatère (a,b,c,d dans l'ordre) en deux triangles. */
export function quad(a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): number[] {
  return [...a, ...b, ...c, ...a, ...c, ...d];
}

/** Disque / cercle de points (xz) à hauteur y. */
export function circlePoints(r: number, y: number, n = 64, cx = 0, cz = 0): [number, number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as [number, number, number];
  });
}

/** Rotation d'une géométrie autour de Y puis translation (placement dans le monde). */
export function placed(g: THREE.BufferGeometry, x: number, y: number, z: number, rotY = 0): THREE.BufferGeometry {
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Rapprochement exponentiel indépendant de la cadence d'images. */
export const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

/** Triangle orienté vers le haut (normale y ≥ 0), pour les rubans posés au sol. */
function up(a: number[], b: number[], c: number[]): number[] {
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  return ny >= 0 ? [...a, ...b, ...c] : [...a, ...c, ...b];
}

/** Ruban plat (largeur `width`) qui suit un chemin (x, z) à la hauteur y ; chemin ouvert ou fermé. */
export function ribbonTris(path: readonly Pt[], width: number, y: number, closed = false): number[] {
  const out: number[] = [];
  const n = path.length;
  const segs = closed ? n : n - 1;
  const h = width / 2;
  for (let i = 0; i < segs; i++) {
    const [ax, az] = path[i];
    const [bx, bz] = path[(i + 1) % n];
    let dx = bx - ax;
    let dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;
    // on prolonge les segments aux jonctions intérieures pour que les angles se recouvrent
    const e0 = closed || i > 0 ? h : 0;
    const e1 = closed || i < segs - 1 ? h : 0;
    const x0 = ax - dx * e0;
    const z0 = az - dz * e0;
    const x1 = bx + dx * e1;
    const z1 = bz + dz * e1;
    const A = [x0 + nx * h, y, z0 + nz * h];
    const B = [x1 + nx * h, y, z1 + nz * h];
    const C = [x1 - nx * h, y, z1 - nz * h];
    const D = [x0 - nx * h, y, z0 - nz * h];
    out.push(...up(A, B, C), ...up(A, C, D));
  }
  return out;
}
