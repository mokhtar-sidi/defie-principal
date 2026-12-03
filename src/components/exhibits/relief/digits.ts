/**
 * Année en relief, en chiffres « à segments » (sept segments hexagonaux) : aucune police, aucun réseau.
 * La géométrie est fusionnée (un seul maillage) et mise en cache par année. Repère : plan XY, relief vers +Z,
 * centrée en x et en y. Unités : mètres.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Chiffre : largeur, hauteur, épaisseur de trait, jeu entre segments, saillie. */
const W = 0.025;
const H = 0.048;
const T = 0.0058;
const GAP = 0.0013;
const DEPTH = 0.0042;
const ADVANCE = W + T + 0.0075;

type Seg = "a" | "b" | "c" | "d" | "e" | "f" | "g";
const SEGMENTS: Record<string, Seg[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "2": ["a", "b", "g", "e", "d"],
  "3": ["a", "b", "g", "c", "d"],
  "4": ["f", "g", "b", "c"],
  "5": ["a", "f", "g", "c", "d"],
  "6": ["a", "f", "g", "e", "c", "d"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
};

/** Centre et orientation de chaque segment dans la boîte du chiffre. */
const PLACE: Record<Seg, { x: number; y: number; vertical: boolean }> = {
  a: { x: 0, y: H / 2, vertical: false },
  g: { x: 0, y: 0, vertical: false },
  d: { x: 0, y: -H / 2, vertical: false },
  f: { x: -W / 2, y: H / 4, vertical: true },
  b: { x: W / 2, y: H / 4, vertical: true },
  e: { x: -W / 2, y: -H / 4, vertical: true },
  c: { x: W / 2, y: -H / 4, vertical: true },
};

const segCache = new Map<boolean, THREE.BufferGeometry>();

/** Un segment : hexagone allongé extrudé, centré en (0, 0), de z = 0 à z = DEPTH. */
function segmentGeometry(vertical: boolean): THREE.BufferGeometry {
  const cached = segCache.get(vertical);
  if (cached) return cached;
  const len = (vertical ? H / 2 : W) - T - GAP;
  const a = len / 2;
  const t = T / 2;
  const pts = [
    [-a - t, 0],
    [-a, t],
    [a, t],
    [a + t, 0],
    [a, -t],
    [-a, -t],
  ];
  const [p0, ...rest] = pts.map(([x, y]) => (vertical ? new THREE.Vector2(y, x) : new THREE.Vector2(x, y)));
  const shape = new THREE.Shape();
  shape.moveTo(p0.x, p0.y);
  rest.forEach((p) => shape.lineTo(p.x, p.y));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 1 });
  segCache.set(vertical, g);
  return g;
}

const yearCache = new Map<string, { geometry: THREE.BufferGeometry; width: number; height: number }>();

export function yearGeometry(year: string) {
  const hit = yearCache.get(year);
  if (hit) return hit;
  const chars = [...year].filter((c) => c in SEGMENTS);
  const total = chars.length * W + (chars.length - 1) * (ADVANCE - W) + T;
  const parts: THREE.BufferGeometry[] = [];
  chars.forEach((c, i) => {
    const cx = -total / 2 + T / 2 + W / 2 + i * ADVANCE;
    // le « 1 » se centre dans sa case (à segments, il serait sinon collé à droite et creuserait un trou dans l'année)
    const dx = c === "1" ? -W / 2 : 0;
    for (const s of SEGMENTS[c]) {
      const p = PLACE[s];
      parts.push(segmentGeometry(p.vertical).clone().translate(cx + p.x + dx, p.y, 0));
    }
  });
  const geometry = (parts.length ? mergeGeometries(parts, false) : null) ?? new THREE.BufferGeometry();
  parts.forEach((p) => p.dispose());
  const out = { geometry, width: total, height: H + T };
  yearCache.set(year, out);
  return out;
}
