/**
 * Géométries procédurales pour les maquettes : révolution à normales explicites (arêtes vives ou
 * adoucies à volonté), plaques à coins arrondis et chanfreins, tubes balayés, profils balayés.
 * Unités : mètres (1 unité de scène = 1 m).
 */
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const V3 = THREE.Vector3;
const HALF_PI = Math.PI / 2;
const TAU = Math.PI * 2;

/* ───────────── Constructeur de maillage (orientation automatique des triangles) ───────────── */

export class MeshBuilder {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0): number {
    const i = this.pos.length / 3;
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    return i;
  }

  /** Triangle orienté pour regarder du côté des normales de sommet ; les triangles dégénérés sont ignorés. */
  tri(a: number, b: number, c: number): void {
    const p = this.pos;
    const n = this.nor;
    const ux = p[3 * b] - p[3 * a];
    const uy = p[3 * b + 1] - p[3 * a + 1];
    const uz = p[3 * b + 2] - p[3 * a + 2];
    const vx = p[3 * c] - p[3 * a];
    const vy = p[3 * c + 1] - p[3 * a + 1];
    const vz = p[3 * c + 2] - p[3 * a + 2];
    const gx = uy * vz - uz * vy;
    const gy = uz * vx - ux * vz;
    const gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-26) return;
    const sx = n[3 * a] + n[3 * b] + n[3 * c];
    const sy = n[3 * a + 1] + n[3 * b + 1] + n[3 * c + 1];
    const sz = n[3 * a + 2] + n[3 * b + 2] + n[3 * c + 2];
    if (gx * sx + gy * sy + gz * sz < 0) this.idx.push(a, c, b);
    else this.idx.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/* ───────────── Révolution à normales explicites ───────────── */

export interface LathePt {
  r: number;
  y: number;
  /** Normale dans le plan du profil (composante radiale, composante verticale). */
  nr: number;
  ny: number;
}
export const lp = (r: number, y: number, nr: number, ny: number): LathePt => ({ r, y, nr, ny });

/** Arc de profil (coin arrondi). Angle 0 = +r, π/2 = +y ; la normale est radiale. */
export function arcPts(cr: number, cy: number, rad: number, a0: number, a1: number, steps: number): LathePt[] {
  const out: LathePt[] = [];
  const n = Math.max(1, steps);
  for (let k = 0; k <= n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    out.push(lp(cr + rad * Math.cos(a), cy + rad * Math.sin(a), Math.cos(a), Math.sin(a)));
  }
  return out;
}

export function buildLathe(profile: LathePt[], segments = 48, phiStart = 0, phiLength = TAU): THREE.BufferGeometry {
  const n = profile.length;
  const mb = new MeshBuilder();
  const vs: number[] = [0];
  for (let j = 1; j < n; j++) vs[j] = vs[j - 1] + Math.hypot(profile[j].r - profile[j - 1].r, profile[j].y - profile[j - 1].y);
  for (let i = 0; i <= segments; i++) {
    const phi = phiStart + (i / segments) * phiLength;
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    for (let j = 0; j < n; j++) {
      const p = profile[j];
      mb.v(p.r * s, p.y, p.r * c, p.nr * s, p.ny, p.nr * c, i / segments, vs[j]);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = j + i * n;
      const b = j + (i + 1) * n;
      mb.quad(a, b, b + 1, a + 1);
    }
  }
  return mb.build();
}

interface BevelOpts {
  b?: number;
  bTop?: number;
  bBot?: number;
  bInTop?: number;
  bInBot?: number;
  steps?: number;
}

/** Profil d'un anneau creux (tube) à coins arrondis. */
export function ringProfile(rIn: number, rOut: number, y0: number, y1: number, o: BevelOpts = {}): LathePt[] {
  const b = o.b ?? 0.0006;
  const bt = o.bTop ?? b;
  const bb = o.bBot ?? b;
  const bit = o.bInTop ?? bt;
  const bib = o.bInBot ?? bb;
  const st = o.steps ?? 2;
  const P: LathePt[] = [];
  P.push(...arcPts(rOut - bb, y0 + bb, bb, -HALF_PI, 0, st));
  P.push(...arcPts(rOut - bt, y1 - bt, bt, 0, HALF_PI, st));
  P.push(...arcPts(rIn + bit, y1 - bit, bit, HALF_PI, Math.PI, st));
  P.push(...arcPts(rIn + bib, y0 + bib, bib, Math.PI, Math.PI + HALF_PI, st));
  P.push({ ...P[0] });
  return P;
}

/** Profil d'un disque / cylindre plein à coins arrondis (axe en r = 0). */
export function discProfile(r: number, y0: number, y1: number, o: BevelOpts = {}): LathePt[] {
  const b = o.b ?? 0.0006;
  const bt = o.bTop ?? b;
  const bb = o.bBot ?? b;
  const st = o.steps ?? 2;
  const P: LathePt[] = [lp(0, y0, 0, -1)];
  P.push(...arcPts(r - bb, y0 + bb, bb, -HALF_PI, 0, st));
  P.push(...arcPts(r - bt, y1 - bt, bt, 0, HALF_PI, st));
  P.push(lp(0, y1, 0, 1));
  return P;
}

/* ───────────── Tubes et profils balayés ───────────── */

/** Tube (section circulaire) le long d'une polyligne ; repère par transport parallèle ; bouchons plats. */
export function tubeGeometry(
  path: THREE.Vector3[],
  radius: number | ((t: number) => number),
  radialSegs = 6,
  caps = true,
): THREE.BufferGeometry {
  const m = path.length;
  const rad = typeof radius === "number" ? () => radius : radius;
  const T: THREE.Vector3[] = [];
  for (let i = 0; i < m; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(m - 1, i + 1)];
    T.push(b.clone().sub(a).normalize());
  }
  const ref = Math.abs(T[0].y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0);
  let n = new V3().crossVectors(T[0], ref).normalize();
  const N: THREE.Vector3[] = [];
  const B: THREE.Vector3[] = [];
  for (let i = 0; i < m; i++) {
    if (i > 0) n = n.clone().addScaledVector(T[i], -n.dot(T[i])).normalize();
    N.push(n.clone());
    B.push(new V3().crossVectors(T[i], n).normalize());
  }
  const mb = new MeshBuilder();
  let len = 0;
  const ringStart: number[] = [];
  for (let i = 0; i < m; i++) {
    if (i > 0) len += path[i].distanceTo(path[i - 1]);
    const r = rad(i / (m - 1));
    ringStart.push(mb.pos.length / 3);
    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * TAU;
      const dx = N[i].x * Math.cos(a) + B[i].x * Math.sin(a);
      const dy = N[i].y * Math.cos(a) + B[i].y * Math.sin(a);
      const dz = N[i].z * Math.cos(a) + B[i].z * Math.sin(a);
      mb.v(path[i].x + dx * r, path[i].y + dy * r, path[i].z + dz * r, dx, dy, dz, j / radialSegs, len);
    }
  }
  for (let i = 0; i < m - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = ringStart[i] + j;
      const b = ringStart[i + 1] + j;
      mb.quad(a, b, b + 1, a + 1);
    }
  }
  if (caps) {
    for (const end of [0, m - 1]) {
      const sign = end === 0 ? -1 : 1;
      const t = T[end];
      const r = rad(end / (m - 1));
      const c = mb.v(path[end].x, path[end].y, path[end].z, sign * t.x, sign * t.y, sign * t.z, 0.5, 0.5);
      const first = mb.pos.length / 3;
      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * TAU;
        const dx = N[end].x * Math.cos(a) + B[end].x * Math.sin(a);
        const dy = N[end].y * Math.cos(a) + B[end].y * Math.sin(a);
        const dz = N[end].z * Math.cos(a) + B[end].z * Math.sin(a);
        mb.v(path[end].x + dx * r, path[end].y + dy * r, path[end].z + dz * r, sign * t.x, sign * t.y, sign * t.z, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
      }
      for (let j = 0; j < radialSegs; j++) mb.tri(c, first + j, first + j + 1);
    }
  }
  return mb.build();
}

export interface ProfilePt {
  /** Décalage latéral, hauteur, puis normale (latérale, hauteur). */
  o: number;
  h: number;
  no: number;
  nh: number;
}

/**
 * Balaye un profil 2D le long d'une polyligne.
 *  - `side` fourni : direction latérale constante (ruban), hauteur = tangente × latérale ;
 *  - sinon : hauteur = `up`, latérale = up × tangente (relief posé sur une surface).
 *  `scale(t)` rétrécit le profil (extrémités arrondies).
 */
export function sweepProfile(
  path: THREE.Vector3[],
  profile: ProfilePt[],
  o: { side?: THREE.Vector3; up?: THREE.Vector3; scale?: (t: number) => number; closed?: boolean } = {},
): THREE.BufferGeometry {
  const m = path.length;
  const up = o.up ?? new V3(0, 1, 0);
  const k = profile.length;
  const mb = new MeshBuilder();
  let len = 0;
  for (let i = 0; i < m; i++) {
    const a = path[o.closed ? (i - 1 + m) % m : Math.max(0, i - 1)];
    const b = path[o.closed ? (i + 1) % m : Math.min(m - 1, i + 1)];
    const T = b.clone().sub(a).normalize();
    const S = o.side ? o.side.clone() : new V3().crossVectors(up, T).normalize();
    const U = o.side ? new V3().crossVectors(T, S).normalize() : up.clone();
    if (i > 0) len += path[i].distanceTo(path[i - 1]);
    const sc = o.scale ? o.scale(i / (m - 1)) : 1;
    for (let j = 0; j < k; j++) {
      const p = profile[j];
      const nx = S.x * p.no + U.x * p.nh;
      const ny = S.y * p.no + U.y * p.nh;
      const nz = S.z * p.no + U.z * p.nh;
      mb.v(
        path[i].x + (S.x * p.o + U.x * p.h) * sc,
        path[i].y + (S.y * p.o + U.y * p.h) * sc,
        path[i].z + (S.z * p.o + U.z * p.h) * sc,
        nx,
        ny,
        nz,
        p.o,
        len,
      );
    }
  }
  for (let i = 0; i < m - 1; i++) {
    for (let j = 0; j < k - 1; j++) {
      const a = i * k + j;
      const b = (i + 1) * k + j;
      mb.quad(a, b, b + 1, a + 1);
    }
  }
  return mb.build();
}

/** Profil en arche (relief arrondi posé sur une surface, base enterrée) : demi-largeur w, hauteur h. */
export function archProfile(w: number, h: number, steps = 4, sink = 0.0002): ProfilePt[] {
  const pts: ProfilePt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - (Math.PI * i) / steps; // de gauche (π) à droite (0)
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push({ o: c * w, h: s * h - sink, no: c * h, nh: s * w }); // normale d'ellipse (non normalisée : normalisée ci-dessous)
  }
  for (const p of pts) {
    const l = Math.hypot(p.no, p.nh) || 1;
    p.no /= l;
    p.nh /= l;
  }
  return pts;
}

/* ───────────── Plaques à coins arrondis ───────────── */

export function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.max(1e-5, Math.min(r, w / 2, h / 2));
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.absarc(x + w - rr, y + rr, rr, -HALF_PI, 0, false);
  s.lineTo(x + w, y + h - rr);
  s.absarc(x + w - rr, y + h - rr, rr, 0, HALF_PI, false);
  s.lineTo(x + rr, y + h);
  s.absarc(x + rr, y + h - rr, rr, HALF_PI, Math.PI, false);
  s.lineTo(x, y + rr);
  s.absarc(x + rr, y + rr, rr, Math.PI, Math.PI + HALF_PI, false);
  return s;
}

/** Points d'un rectangle arrondi (sens trigonométrique), pour les filets en relief. */
export function roundedRectPoints(w: number, h: number, r: number, arcSteps = 5, y = 0): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  const corners: Array<[number, number, number]> = [
    [hw - rr, hh - rr, 0],
    [-hw + rr, hh - rr, HALF_PI],
    [-hw + rr, -hh + rr, Math.PI],
    [hw - rr, -hh + rr, Math.PI + HALF_PI],
  ];
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i <= arcSteps; i++) {
      const a = a0 + (HALF_PI * i) / arcSteps;
      pts.push(new V3(cx + rr * Math.cos(a), y, cz + rr * Math.sin(a)));
    }
  }
  pts.push(pts[0].clone());
  return pts;
}

/**
 * Plaque épaisse à coins arrondis et arêtes chanfreinées/adoucies.
 * Posée à plat : plan XZ centré, épaisseur vers +Y, dessous à y = 0. UV en mètres (pavage libre).
 */
export function slabGeometry(w: number, d: number, t: number, r: number, bevel = 0.0006, bevelSegments = 2, curveSegments = 6): THREE.BufferGeometry {
  const bv = Math.min(bevel, t / 2 - 1e-5);
  const shape = roundedRectShape(w - 2 * bv, d - 2 * bv, Math.max(r - bv, 1e-4));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(t - 2 * bv, 1e-5),
    bevelEnabled: true,
    bevelThickness: bv,
    bevelSize: bv,
    bevelOffset: 0,
    bevelSegments,
    curveSegments,
    steps: 1,
  });
  g.rotateX(-HALF_PI);
  g.translate(0, bv, 0);
  return toCreasedNormals(g, Math.PI / 5);
}

/** Extrusion d'un profil quelconque, chanfreinée, normales adoucies hors arêtes vives. */
export function extrudeShape(shape: THREE.Shape, depth: number, bevel = 0.0006, bevelSegments = 2, curveSegments = 10, crease = Math.PI / 5): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - 2 * bevel, 1e-5),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: 0,
    bevelSegments,
    curveSegments,
    steps: 1,
  });
  g.translate(0, 0, bevel);
  return toCreasedNormals(g, crease);
}

/** UV « projection cubique » en mètres : l'axe dominant de la normale choisit le plan de projection. */
export function boxProjectUV(g: THREE.BufferGeometry, scale = 1): THREE.BufferGeometry {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else if (ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv[2 * i] = u * scale;
    uv[2 * i + 1] = v * scale;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Fusionne des géométries (attributs position/normal/uv, tout converti en non indexé). */
export function mergeGeos(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = list.map((g) => {
    const x = g.index ? g.toNonIndexed() : g.clone();
    for (const name of Object.keys(x.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") x.deleteAttribute(name);
    return x;
  });
  const out = mergeGeometries(flat, false);
  flat.forEach((g) => g.dispose());
  return out ?? new THREE.BufferGeometry();
}

/** Applique une matrice (translation / rotation / échelle) à une copie de la géométrie. */
export function placed(g: THREE.BufferGeometry, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]): THREE.BufferGeometry {
  const m = new THREE.Matrix4().compose(new V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale));
  return g.clone().applyMatrix4(m);
}

/** Demi-sphère aplatie (dôme) : rayon 1, hauteur `squash`, normales exactes pour l'ellipsoïde. */
export function domeGeometry(radialSegs = 8, rings = 2, squash = 0.6): THREE.BufferGeometry {
  const mb = new MeshBuilder();
  const rowStart: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const th = (j / rings) * HALF_PI; // 0 = sommet, π/2 = base
    const sr = Math.sin(th);
    const cy = Math.cos(th);
    rowStart.push(mb.pos.length / 3);
    for (let i = 0; i <= radialSegs; i++) {
      const a = (i / radialSegs) * TAU;
      const x = sr * Math.cos(a);
      const z = sr * Math.sin(a);
      // normale d'un ellipsoïde aplati : (x, y/squash², z) normalisée avec y = cy*squash
      const ny = cy / squash;
      const l = Math.hypot(x, ny, z) || 1;
      mb.v(x, cy * squash, z, x / l, ny / l, z / l, i / radialSegs, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < radialSegs; i++) {
      const a = rowStart[j] + i;
      const b = rowStart[j + 1] + i;
      mb.quad(a, b, b + 1, a + 1);
    }
  }
  return mb.build();
}
