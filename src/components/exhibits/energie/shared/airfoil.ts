/**
 * Profils d'aile (NACA 4 chiffres), coques minces et extrusion effilée (ExtrudeGeometry + déformation de sommets).
 * Repère de profil : x = corde (0 = bord d'attaque → C = bord de fuite), y = épaisseur ; l'extrusion court sur z (envergure).
 */
import * as THREE from "three";
import { crease } from "./geo";

export interface Foil {
  /** cambrure max (fraction de corde) */
  m: number;
  /** position de la cambrure max */
  p: number;
  /** épaisseur relative */
  t: number;
}

const yt = (c: number, f: Foil) => 5 * f.t * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1015 * c ** 4);
const ycam = (c: number, f: Foil) =>
  c < f.p ? (f.m / (f.p * f.p)) * (2 * f.p * c - c * c) : (f.m / (1 - f.p) ** 2) * (1 - 2 * f.p + 2 * f.p * c - c * c);

/** Ordonnée (fraction de corde) de l'extrados (side = 1) ou de l'intrados (side = −1). */
export const yFoil = (c: number, side: 1 | -1, f: Foil) => ycam(c, f) + side * yt(c, f);

/** Point du profil à la fraction de corde c, décalé de `off` (m) le long de la normale sortante. Corde C en mètres. */
export function surf(c: number, side: 1 | -1, f: Foil, C: number, off = 0): [number, number] {
  const e = 1e-4;
  const c0 = Math.max(0, c - e);
  const c1 = Math.min(1, c + e);
  const dy = ((yFoil(c1, side, f) - yFoil(c0, side, f)) * C) / ((c1 - c0) * C);
  let nx = -side * dy;
  let ny = side;
  const len = Math.hypot(nx, ny);
  nx /= len;
  ny /= len;
  return [c * C + nx * off, yFoil(c, side, f) * C + ny * off];
}

/** n+1 abscisses de corde entre a et b, resserrées vers le bord d'attaque (répartition cosinus). */
export function chordSpan(n: number, a: number, b: number): number[] {
  const ba = Math.acos(1 - 2 * a);
  const bb = Math.acos(1 - 2 * b);
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(0.5 * (1 - Math.cos(ba + ((bb - ba) * i) / n)));
  return out;
}

type Pt = [number, number];

function toShape(points: Pt[]): THREE.Shape {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}

/** Bande de peau d'extrados / d'intrados entre les cordes a et b (épaisseur `th`). */
export function stripShape(side: 1 | -1, a: number, b: number, f: Foil, C: number, th: number, n = 26): THREE.Shape {
  const cs = chordSpan(n, a, b);
  const outer = cs.map((c) => surf(c, side, f, C, 0));
  const inner = cs.map((c) => surf(c, side, f, C, -th)).reverse();
  return toShape([...outer, ...inner]);
}

/** Nez du profil : de l'intrados (corde a) autour du bord d'attaque jusqu'à l'extrados (corde a). */
export function noseShape(a: number, f: Foil, C: number, th: number, n = 16): THREE.Shape {
  const cs = chordSpan(n, 0, a);
  const up = [...cs].reverse().map((c) => surf(c, 1, f, C, 0)); // a → 0 sur l'extrados
  const lo = cs.slice(1).map((c) => surf(c, -1, f, C, 0)); // 0 → a sur l'intrados
  const outer: Pt[] = [...up, ...lo];
  const iu = [...cs].reverse().map((c) => surf(c, 1, f, C, -th));
  const il = cs.slice(1).map((c) => surf(c, -1, f, C, -th));
  const inner: Pt[] = [...iu, ...il].reverse();
  return toShape([...outer, ...inner]);
}

/** Pointe arrière pleine, de la corde a au bord de fuite. */
export function wedgeShape(a: number, f: Foil, C: number, n = 12): THREE.Shape {
  const cs = chordSpan(n, a, 1);
  const up = cs.map((c) => surf(c, 1, f, C, 0));
  const lo = [...cs].reverse().map((c) => surf(c, -1, f, C, 0));
  return toShape([...up, ...lo]);
}

/** Contour intérieur fermé (derrière la peau) jusqu'à la corde a : sert de gabarit aux nervures. */
export function innerShape(a: number, f: Foil, C: number, th: number, grow = 0, n = 30): THREE.Shape {
  const cs = chordSpan(n, 0.004, a);
  const up = [...cs].reverse().map((c) => surf(c, 1, f, C, -th + grow));
  const lo = cs.map((c) => surf(c, -1, f, C, -th + grow));
  return toShape([...up, ...lo]);
}

/** Cercle (trou d'allègement). */
export function holePath(cx: number, cy: number, r: number, seg = 22): THREE.Path {
  const p = new THREE.Path();
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

export interface Taper {
  /** échelle (corde / corde de référence) en fonction de l'abscisse d'envergure X */
  s: (X: number) => number;
  /** z du bord d'attaque (monde) */
  zLE: number;
}

export interface PartOpts {
  /** projection UV des parois : (X, fraction de corde) → (u, v) */
  uv?: (X: number, chord: number) => [number, number];
  C: number;
  /** angle de crête pour le lissage des normales */
  crease?: number;
}

/**
 * Extrude une forme de profil entre x0 et x1 (envergure), l'effile (échelle linéaire de la corde et de l'épaisseur),
 * puis l'oriente dans le repère monde : x = envergure, y = épaisseur, z = corde (bord d'attaque vers +z).
 */
export function wingPart(shape: THREE.Shape, x0: number, x1: number, taper: Taper, o: PartOpts): THREE.BufferGeometry {
  const depth = x1 - x0;
  const V2 = THREE.Vector2;
  const gen = {
    generateTopUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number) {
      return [new V2(v[a * 3], v[a * 3 + 1]), new V2(v[b * 3], v[b * 3 + 1]), new V2(v[c * 3], v[c * 3 + 1])];
    },
    generateSideWallUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number, d: number) {
      const f = (i: number) => {
        const px = v[i * 3];
        const pz = v[i * 3 + 2];
        const [u, w] = o.uv ? o.uv(x0 + pz, px / o.C) : [x0 + pz, px];
        return new V2(u, w);
      };
      return [f(a), f(b), f(c), f(d)];
    },
  };
  const geo = new THREE.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: false, curveSegments: 1, UVGenerator: gen });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const X = x0 + pz;
    const sc = taper.s(X);
    pos.setXYZ(i, X, py * sc, taper.zLE - px * sc);
  }
  pos.needsUpdate = true;
  return crease(geo, o.crease ?? 0.62);
}
