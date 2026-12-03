/**
 * Relief générique : pictogramme d'une pièce (grille 64 × 64, `src/data/pictos`) → géométrie 3D.
 *  - `pleins` (règle evenodd) → SVGLoader.parse → ShapePath.toShapes() → ExtrudeGeometry à léger biseau ;
 *  - `traits` (détails au trait) → rubans fins posés sur la face avant (gravure sombre) ;
 *  - pièces imaginées : pastilles de laiton régulièrement espacées près du bord de la face avant (liseré pointillé).
 * Repère de sortie : mètres, plan XY, relief vers +Z centré en z = 0, base du dessin à y = 0, centré en x.
 * Géométries mises en cache par pictogramme ; budget < 8 000 triangles par pièce.
 * À appeler côté client uniquement (SVGLoader s'appuie sur DOMParser).
 */
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PICTO_TRAIT, type Picto } from "@/data/pictos";

/** Dimensions du relief (mètres). */
export const RELIEF = {
  /** Boîte dans laquelle le dessin est inscrit. */
  fitW: 0.44,
  fitH: 0.46,
  /** Épaisseur de la plaque et biseau. */
  depth: 0.024,
  bevelT: 0.0035,
  bevelS: 0.0028,
} as const;

/** Cote (z) de la face avant du relief. */
export const FRONT_Z = RELIEF.depth / 2 + RELIEF.bevelT;

/** Nombre maximal de points de contour (borne le nombre de triangles : ≈ 8 par point). */
const MAX_POINTS = 560;
const MAX_TRAIT_TRIANGLES = 1600;
const MAX_STUDS = 110;
/** Rayon des pastilles du liseré pointillé (mètres) ; partagé avec le médaillon de repli. */
export const STUD_R = 0.0046;

export interface ReliefGeo {
  body: THREE.BufferGeometry;
  /** Gravure (rubans à plat, z = face avant) ; null s'il n'y a pas de traits. */
  traits: THREE.BufferGeometry | null;
  /** Pastilles du liseré pointillé (pièces imaginées) ; null si aucune. */
  studs: THREE.BufferGeometry | null;
  width: number;
  height: number;
  triangles: number;
}

interface Contour {
  outer: THREE.Vector2[];
  holes: THREE.Vector2[][];
}

const cache = new Map<string, ReliefGeo | null>();

/** Empreinte rapide d'un pictogramme (la géométrie est mise en cache par slug + empreinte : le HMR des dessins la renouvelle). */
function hash(picto: Picto): string {
  const s = picto.pleins.join("|") + "#" + (picto.traits ?? []).join("|");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

function svgDoc(inner: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
}
const clean = (d: string) => d.replace(/["<>]/g, "");

function shapesOf(picto: Picto): THREE.Shape[] {
  const doc = svgDoc(picto.pleins.map((d) => `<path d="${clean(d)}" fill="#000" fill-rule="evenodd"/>`).join(""));
  const { paths } = new SVGLoader().parse(doc);
  return paths.flatMap((p) => p.toShapes());
}

function contoursOf(shapes: THREE.Shape[], divisions: number): Contour[] {
  return shapes.map((s) => {
    const { shape, holes } = s.extractPoints(divisions);
    return { outer: shape, holes };
  });
}
const countPoints = (cs: Contour[]) => cs.reduce((n, c) => n + c.outer.length + c.holes.reduce((m, h) => m + h.length, 0), 0);

/** Aire signée (positive si le contour tourne dans le sens trigonométrique). */
function signedArea(pts: THREE.Vector2[]) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j].x * pts[i].y - pts[i].x * pts[j].y;
  return a / 2;
}

function inside(p: THREE.Vector2, poly: THREE.Vector2[]) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) ins = !ins;
  }
  return ins;
}

/** Rubans de gravure : chaque trait → bande plate (SVGLoader.pointsToStroke), ramenée dans le repère du relief. */
function buildTraits(traits: string[], tf: (x: number, y: number) => [number, number]): THREE.BufferGeometry | null {
  const doc = svgDoc(
    traits
      .map((d) => `<path d="${clean(d)}" fill="none" stroke="#000" stroke-width="${PICTO_TRAIT}" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join(""),
  );
  const { paths } = new SVGLoader().parse(doc);
  const style = SVGLoader.getStrokeStyle(PICTO_TRAIT, "#000", "round", "round");
  const parts: THREE.BufferGeometry[] = [];
  for (const path of paths) {
    for (const sub of path.subPaths) {
      const pts = sub.getPoints(6);
      if (pts.length < 2) continue;
      const g = SVGLoader.pointsToStroke(pts, style, 3, 0.3) as THREE.BufferGeometry | null;
      if (!g || !g.attributes.position) continue;
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const [x, y] = tf(pos.getX(i), pos.getY(i));
        pos.setXYZ(i, x, y, FRONT_Z + 0.0007);
      }
      pos.needsUpdate = true;
      g.deleteAttribute("uv");
      g.deleteAttribute("normal");
      parts.push(g.index ? g.toNonIndexed() : g);
    }
  }
  if (!parts.length) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) return null;
  if (merged.attributes.position.count / 3 > MAX_TRAIT_TRIANGLES) {
    merged.dispose();
    return null;
  }
  merged.computeVertexNormals();
  return merged;
}

/**
 * Pastilles de laiton le long des contours extérieurs, légèrement en retrait du bord (liseré pointillé).
 * Un point qui tomberait dans un trou du dessin est écarté (une pastille ne flotte jamais dans le vide).
 */
function buildStuds(contours: { outer: THREE.Vector2[]; holes: THREE.Vector2[][] }[]): THREE.BufferGeometry | null {
  const R = STUD_R;
  const INSET = RELIEF.bevelS + R + 0.0022;
  let step = 0.031;
  const outers = contours.map((c) => c.outer);
  const perimeter = outers.reduce((n, o) => n + o.reduce((m, p, i) => m + p.distanceTo(o[(i + 1) % o.length]), 0), 0);
  step = Math.max(step, perimeter / MAX_STUDS);

  const spots: [number, number][] = [];
  for (const { outer, holes } of contours) {
    const ccw = signedArea(outer) > 0;
    const n = outer.length;
    let carry = step / 2;
    for (let i = 0; i < n; i++) {
      const a = outer[i];
      const b = outer[(i + 1) % n];
      const len = a.distanceTo(b);
      if (len < 1e-6) continue;
      const tx = (b.x - a.x) / len;
      const ty = (b.y - a.y) / len;
      const nx = ccw ? -ty : ty;
      const ny = ccw ? tx : -tx;
      let d = carry;
      while (d <= len) {
        const p = new THREE.Vector2(a.x + tx * d + nx * INSET, a.y + ty * d + ny * INSET);
        if (inside(p, outer) && !holes.some((h) => inside(p, h))) spots.push([p.x, p.y]);
        d += step;
      }
      carry = d - len;
    }
  }
  if (!spots.length) return null;
  const dome = new THREE.SphereGeometry(R, 7, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const parts = spots.map(([x, y]) => dome.clone().translate(x, y, FRONT_Z));
  dome.dispose();
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function build(picto: Picto, withStuds: boolean): ReliefGeo | null {
  const shapes = shapesOf(picto);
  if (!shapes.length) return null;

  // contours, plus ou moins finement échantillonnés pour rester sous le budget de triangles
  let cs: Contour[] = [];
  for (const div of [10, 6, 4, 3, 2]) {
    cs = contoursOf(shapes, div);
    if (countPoints(cs) <= MAX_POINTS) break;
  }

  // emprise du dessin (axe y retourné : le SVG a l'origine en haut), mise à l'échelle et recentrage
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of cs) {
    for (const p of c.outer) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, -p.y);
      maxY = Math.max(maxY, -p.y);
    }
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  if (!(bw > 0.5) || !(bh > 0.5)) return null;
  const s = Math.min(RELIEF.fitW / bw, RELIEF.fitH / bh);
  const cx = (minX + maxX) / 2;
  const tf = (x: number, y: number): [number, number] => [(x - cx) * s, (-y - minY) * s];
  const tv = (p: THREE.Vector2) => new THREE.Vector2(...tf(p.x, p.y));

  const outers = cs.map((c) => c.outer.map(tv));
  const outShapes = cs.map((c, i) => {
    const sh = new THREE.Shape(outers[i]);
    sh.holes = c.holes.map((h) => new THREE.Path(h.map(tv)));
    return sh;
  });

  const extruded = new THREE.ExtrudeGeometry(outShapes, {
    depth: RELIEF.depth,
    bevelEnabled: true,
    bevelThickness: RELIEF.bevelT,
    bevelSize: RELIEF.bevelS,
    bevelSegments: 1,
    steps: 1,
    curveSegments: 1,
  });
  extruded.translate(0, 0, -RELIEF.depth / 2);
  const body = toCreasedNormals(extruded, 0.75);
  extruded.dispose();

  let traits: THREE.BufferGeometry | null = null;
  if (picto.traits?.length) {
    try {
      traits = buildTraits(picto.traits, tf);
    } catch {
      traits = null;
    }
  }
  const studs = withStuds
    ? buildStuds(cs.map((c, i) => ({ outer: outers[i], holes: c.holes.map((h) => h.map(tv)) })))
    : null;

  const tris = (g: THREE.BufferGeometry | null) => (g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0);
  return { body, traits, studs, width: bw * s, height: bh * s, triangles: tris(body) + tris(traits) + tris(studs) };
}

/**
 * Géométrie du relief d'une pièce, ou null si le pictogramme manque ou ne se lit pas (on affiche alors le médaillon).
 * Mise en cache : le même pictogramme n'est calculé qu'une fois.
 */
export function getReliefGeo(slug: string, picto: Picto | undefined, withStuds: boolean): ReliefGeo | null {
  if (!picto || !picto.pleins.length) return null;
  const key = `${slug}:${withStuds ? "i" : "d"}:${hash(picto)}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let geo: ReliefGeo | null = null;
  try {
    geo = build(picto, withStuds);
  } catch (e) {
    console.warn(`[relief] pictogramme illisible : ${slug}`, e);
  }
  cache.set(key, geo);
  return geo;
}

/** Libère les géométries en cache (rarement utile : elles sont légères). */
export function disposeReliefCache() {
  cache.forEach((g) => {
    g?.body.dispose();
    g?.traits?.dispose();
    g?.studs?.dispose();
  });
  cache.clear();
}
