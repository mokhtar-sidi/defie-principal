"use client";

/**
 * Boîte à outils partagée des maquettes de la salle Santé (agent « exhibits-sante »).
 * Tout est procédural : aucun asset réseau. Les textures sont des CanvasTexture créées côté client
 * (les composants les construisent dans useMemo et les libèrent au démontage via useMade).
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Pt = [number, number];

/* ───────────────────────── PRNG, bruit, couleurs ───────────────────────── */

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

export interface Noise {
  /** Bruit de valeur lissé dans [0,1], périodique de période `size` cellules. */
  n(x: number, y: number): number;
  /** Bruit fractal dans [0,1]. Ne se raccorde PAS d'une tuile à l'autre (voir makeTileNoise dans oued.ts pour une tuile répétée). */
  fbm(x: number, y: number, octaves?: number, gain?: number): number;
}

export function makeNoise(seed: number, size = 64): Noise {
  const r = mulberry32(seed);
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const sm = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = sm(x - xi);
    const yf = sm(y - yi);
    const x0 = ((xi % size) + size) % size;
    const x1 = (x0 + 1) % size;
    const y0 = ((yi % size) + size) % size;
    const y1 = (y0 + 1) % size;
    const a = g[y0 * size + x0];
    const b = g[y0 * size + x1];
    const c = g[y1 * size + x0];
    const d = g[y1 * size + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (x: number, y: number, octaves = 4, gain = 0.5) => {
    let amp = 1;
    let sum = 0;
    let norm = 0;
    let f = 1;
    for (let o = 0; o < octaves; o++) {
      sum += amp * n(x * f, y * f);
      norm += amp;
      amp *= gain;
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
export const mixn = (a: number, b: number, t: number) => a + (b - a) * t;

export type RGB = [number, number, number];
export function hexRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [mixn(a[0], b[0], t), mixn(a[1], b[1], t), mixn(a[2], b[2], t)];
export const rgbCss = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

/* ───────────────────────── Canvas & textures ───────────────────────── */

export interface TexOpts {
  /** Texture de couleur (sRGB). Défaut : oui. Mettre false pour bump / normal / rugosité. */
  srgb?: boolean;
  repeat?: boolean;
  aniso?: number;
}

function finishTex(canvas: HTMLCanvasElement, o: TexOpts): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  if (o.srgb ?? true) t.colorSpace = THREE.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = o.aniso ?? 8;
  t.needsUpdate = true;
  return t;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return { canvas, ctx };
}

/** Texture dessinée à la main (API canvas 2D). Renvoie null côté serveur. */
export function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  o: TexOpts = {},
): THREE.CanvasTexture | null {
  const c = makeCanvas(w, h);
  if (!c) return null;
  draw(c.ctx, w, h);
  return finishTex(c.canvas, o);
}

/** Texture calculée pixel par pixel. `f(u, v)` renvoie [r,g,b,a] en 0..255 ; v = 1 en haut de l'image. */
export function pixelTex(
  w: number,
  h: number,
  f: (u: number, v: number, x: number, y: number) => number[],
  o: TexOpts = {},
): THREE.CanvasTexture | null {
  const c = makeCanvas(w, h);
  if (!c) return null;
  const img = c.ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = f((x + 0.5) / w, 1 - (y + 0.5) / h, x, y);
      const i = (y * w + x) * 4;
      d[i] = px[0];
      d[i + 1] = px[1];
      d[i + 2] = px[2];
      d[i + 3] = px[3] ?? 255;
    }
  }
  c.ctx.putImageData(img, 0, 0);
  return finishTex(c.canvas, o);
}

/** Carte de relief (bumpMap) en niveaux de gris à partir d'une fonction de hauteur 0..1. */
export function bumpTex(w: number, h: number, f: (u: number, v: number) => number, o: TexOpts = {}): THREE.CanvasTexture | null {
  return pixelTex(
    w,
    h,
    (u, v) => {
      const g = Math.round(clamp01(f(u, v)) * 255);
      return [g, g, g, 255];
    },
    { srgb: false, repeat: true, ...o },
  );
}

/** Carte de normales (espace tangent) calculée depuis une fonction de hauteur ; se raccorde si `f` est périodique. */
export function normalTex(
  w: number,
  h: number,
  f: (u: number, v: number) => number,
  strength: number,
  o: TexOpts = {},
): THREE.CanvasTexture | null {
  const c = makeCanvas(w, h);
  if (!c) return null;
  const H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = f((x + 0.5) / w, 1 - (y + 0.5) / h);
  const img = c.ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const ya = (y - 1 + h) % h;
    const yb = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xa = (x - 1 + w) % w;
      const xb = (x + 1) % w;
      const dx = (H[y * w + xb] - H[y * w + xa]) * strength;
      const dy = (H[ya * w + x] - H[yb * w + x]) * strength; // rangée du dessus = v croissant
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      d[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  c.ctx.putImageData(img, 0, 0);
  return finishTex(c.canvas, { srgb: false, repeat: true, ...o });
}

/** Remplit tout le canvas d'une couleur de base modulée par du bruit fractal (grain de peinture, de papier, de plâtre…). */
export function fillNoise(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: RGB,
  amount: number,
  noise: Noise,
  fx: number,
  fy: number,
  octaves = 4,
  tint: RGB = [1, 1, 1],
) {
  const img = g.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (noise.fbm((x / w) * fx, (y / h) * fy, octaves) - 0.5) * 2 * amount * 255;
      const i = (y * w + x) * 4;
      d[i] = base[0] + k * tint[0];
      d[i + 1] = base[1] + k * tint[1];
      d[i + 2] = base[2] + k * tint[2];
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

/** Peinture vert-de-gris patiné (sRGB) : mouchetures claires et sombres, pour la croix médicale. */
export function patinaTex(size = 256, seed = 5): THREE.CanvasTexture | null {
  const nz = makeNoise(seed, 64);
  const dark = hexRgb("#4f8370");
  const mid = hexRgb("#6f9f8a");
  const light = hexRgb("#9cc6b1");
  return pixelTex(
    size,
    size,
    (u, v) => {
      const a = nz.fbm(u * 12, v * 12, 4);
      const b = nz.fbm(u * 64 + 7, v * 64 + 3, 2);
      let c = mixRgb(dark, mid, smoothstep(0.28, 0.72, a));
      c = mixRgb(c, light, smoothstep(0.55, 0.9, b) * 0.3);
      const k = 1 + (nz.n(u * 64, v * 64) - 0.5) * 0.06;
      return [c[0] * k, c[1] * k, c[2] * k, 255];
    },
    { repeat: true },
  );
}

/** Mémorise un objet jetable (texture, géométrie…) le temps de la vie du composant et le libère au démontage. */
export function useMade<T>(make: () => T): T {
  const v = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      disposeDeep(v);
    },
    [v],
  );
  return v;
}

function disposeDeep(v: unknown, seen = new Set<unknown>()) {
  if (!v || typeof v !== "object" || seen.has(v)) return;
  seen.add(v);
  const o = v as { dispose?: () => void };
  if (typeof o.dispose === "function") {
    o.dispose();
    return;
  }
  if (Array.isArray(v)) {
    v.forEach((x) => disposeDeep(x, seen));
    return;
  }
  Object.values(v as Record<string, unknown>).forEach((x) => disposeDeep(x, seen));
}

/* ───────────────────────── Formes 2D & extrusions ───────────────────────── */

export function roundedRectPoints(w: number, h: number, r: number, seg = 6): THREE.Vector2[] {
  r = Math.min(r, w / 2, h / 2);
  const pts: THREE.Vector2[] = [];
  const corners: [number, number, number][] = [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
    [w / 2 - r, -h / 2 + r, 1.5 * Math.PI],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
  }
  return pts;
}

export function roundedRectShape(w: number, h: number, r: number, seg = 6, hole?: { w: number; h: number; r: number }): THREE.Shape {
  const s = new THREE.Shape(roundedRectPoints(w, h, r, seg));
  if (hole) s.holes.push(new THREE.Path(roundedRectPoints(hole.w, hole.h, hole.r, seg)));
  return s;
}

/** Polygone aux sommets arrondis (convexes ou concaves) : courbe de Bézier quadratique à chaque coin. */
export function roundedPolygonPoints(poly: Pt[], r: number, seg = 4): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i];
    const a = poly[(i - 1 + n) % n];
    const b = poly[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la / 2);
    const rb = Math.min(r, lb / 2);
    const p0: Pt = [p[0] + ((a[0] - p[0]) / la) * ra, p[1] + ((a[1] - p[1]) / la) * ra];
    const p1: Pt = [p[0] + ((b[0] - p[0]) / lb) * rb, p[1] + ((b[1] - p[1]) / lb) * rb];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const x = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p[0] + t * t * p1[0];
      const y = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p[1] + t * t * p1[1];
      out.push(new THREE.Vector2(x, y));
    }
  }
  return out;
}

/** Croix médicale générique (signe « plus » aux bras égaux, coins adoucis), centrée sur l'origine. */
export function crossShape(size: number, arm = 0.34, round = 0.045): THREE.Shape {
  const h = size / 2;
  const a = (size * arm) / 2;
  const poly: Pt[] = [
    [-a, h], [a, h], [a, a], [h, a], [h, -a], [a, -a],
    [a, -h], [-a, -h], [-a, -a], [-h, -a], [-h, a], [-a, a],
  ];
  return new THREE.Shape(roundedPolygonPoints(poly, size * round, 3));
}

/** Extrusion dont les normales sont lissées sauf aux arêtes vives (ExtrudeGeometry seule est facettée). */
export function extrudeSmooth(shape: THREE.Shape, opts: THREE.ExtrudeGeometryOptions, crease = Math.PI / 5): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, opts);
  // toCreasedNormals quantifie les positions au centième d'unité : on calcule en « millimètres » puis on revient aux mètres.
  g.scale(1000, 1000, 1000);
  const out = toCreasedNormals(g, crease);
  out.scale(0.001, 0.001, 0.001);
  return out;
}

/** Anneau rectangulaire arrondi extrudé verticalement (Y) de y = 0 à `height` : nervure, pare-chocs, joint. */
export function ringY(
  outer: { w: number; d: number; r: number },
  inner: { w: number; d: number; r: number },
  height: number,
  bevel = 0.0015,
): THREE.BufferGeometry {
  const b = bevel;
  const shape = roundedRectShape(outer.w - 2 * b, outer.d - 2 * b, Math.max(outer.r - b, 0.001), 6, {
    w: inner.w + 2 * b,
    h: inner.d + 2 * b,
    r: Math.max(inner.r + b, 0.001),
  });
  const g = extrudeSmooth(shape, { depth: Math.max(height - 2 * b, 0.0005), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, b);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** UV planaires (x,y) → [0,1]² sur `size`, pour plaquer une texture sur une forme extrudée. */
export function planarUV(g: THREE.BufferGeometry, size: number): THREE.BufferGeometry {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / size + 0.5;
    uv[i * 2 + 1] = p.getY(i) / size + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Croix extrudée en relief, posée sur le plan z = 0 et s'élevant vers +Z. */
export function crossGeometry(size: number, depth: number, bevel = depth * 0.35): THREE.BufferGeometry {
  const g = extrudeSmooth(crossShape(size), {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 3,
  });
  g.translate(0, 0, bevel);
  planarUV(g, size);
  return g;
}

/** Anneau rectangulaire arrondi (sangle) extrudé le long de +Z puis tourné pour s'enrouler autour de l'axe X. */
export function strapRingGeometry(w: number, h: number, r: number, thick: number, width: number): THREE.BufferGeometry {
  const shape = roundedRectShape(w + thick * 2, h + thick * 2, r + thick, 8, { w, h, r });
  const g = extrudeSmooth(shape, { depth: width, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -width / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/* ───────────────────────── Révolution, boîtes, tubes ───────────────────────── */

/** Points d'un arc de cercle (profil de révolution), angles en radians. */
export function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, n = 6): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

/** Profil (r, y) → géométrie de révolution autour de Y. Dupliquer un point = arête vive. */
export function latheGeo(profile: Pt[], seg = 48, start = 0, len = Math.PI * 2): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
    start,
    len,
  );
}

export function roundedBox(w: number, h: number, d: number, r: number, seg = 3): THREE.BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, seg, r);
}

export function tubeGeo(points: THREE.Vector3[], radius: number, tubular = 24, radial = 8, closed = false): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, "centripetal"), tubular, radius, radial, closed);
}

/** Segment cylindrique entre deux points (câble, haubans…) : géométrie déjà orientée, en coordonnées du parent. */
export function rodGeo(a: THREE.Vector3, b: THREE.Vector3, radius: number, radial = 6): THREE.BufferGeometry {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(radius, radius, len, radial, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

/* ───────────────────────── Profils d'aile & lofts ───────────────────────── */

/** Contour fermé (TE haut → bord d'attaque → TE bas) d'un profil NACA symétrique ou cambré, abscisses 0..1. */
export function airfoilLoop(n: number, tc: number, camber = 0, camberPos = 0.4): Pt[] {
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const x = (1 - Math.cos((Math.PI * k) / (n - 1))) / 2;
    const yt = 5 * tc * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    let yc = 0;
    if (camber) {
      yc =
        x < camberPos
          ? (camber / camberPos ** 2) * (2 * camberPos * x - x * x)
          : (camber / (1 - camberPos) ** 2) * (1 - 2 * camberPos + 2 * camberPos * x - x * x);
    }
    top.push([x, yc + yt]);
    bot.push([x, yc - yt]);
  }
  return [...top.reverse(), ...bot.slice(1)];
}

/** Relie des sections (contours de même nombre de points) en une surface ; les normales sortent du volume. */
export function loftSections(sections: THREE.Vector3[][]): THREE.BufferGeometry {
  const nS = sections.length;
  const nP = sections[0].length;
  const pos = new Float32Array(nS * nP * 3);
  const uv = new Float32Array(nS * nP * 2);
  sections.forEach((sec, i) =>
    sec.forEach((p, j) => {
      const k = i * nP + j;
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      uv[k * 2] = j / (nP - 1);
      uv[k * 2 + 1] = i / (nS - 1);
    }),
  );
  const idx: number[] = [];
  for (let i = 0; i < nS - 1; i++) {
    for (let j = 0; j < nP - 1; j++) {
      const a = i * nP + j;
      const b = a + 1;
      const c = a + nP;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return makeOutward(g);
}

/** Retourne les faces si le volume signé est négatif (surfaces fermées), puis recalcule les normales. */
export function makeOutward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position;
  const ix = g.index!;
  let vol = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i));
    b.fromBufferAttribute(p, ix.getX(i + 1));
    c.fromBufferAttribute(p, ix.getX(i + 2));
    vol += a.dot(b.clone().cross(c));
  }
  if (vol < 0) {
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, t);
    }
  }
  g.computeVertexNormals();
  return g;
}

export interface Station {
  /** Coordonnée le long de l'envergure. */
  s: number;
  chord: number;
  /** Abscisse du bord d'attaque. */
  xLE: number;
  /** Hauteur (aile) ou décalage latéral (dérive) du plan moyen. */
  off: number;
  /** Épaisseur relative. */
  tc: number;
}

/**
 * Surface portante par lofting de profils.
 *  - plane "wing" : envergure le long de Z, épaisseur selon Y ;
 *  - plane "fin"  : envergure le long de Y, épaisseur selon Z.
 */
export function wingLoft(stations: Station[], plane: "wing" | "fin", n = 14, camber = 0): THREE.BufferGeometry {
  const sections = stations.map((st) => {
    const lp = airfoilLoop(n, Math.max(st.tc, 1e-4), camber);
    return lp.map(([xc, yc]) => {
      const x = st.xLE + st.chord * xc;
      const t = st.off + st.chord * yc;
      return plane === "wing" ? new THREE.Vector3(x, t, st.s) : new THREE.Vector3(x, st.s, t);
    });
  });
  return loftSections(sections);
}
