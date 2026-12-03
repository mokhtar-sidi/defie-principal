/**
 * Géométries de la clé reconstituée : corps de laiton (rainure comprise), porte-clés d'ivoire, anneau d'acier.
 * Tout est construit en millimètres puis mis à l'échelle (1 unité de scène = 1 m).
 * Les UV pointent dans la photographie : une face supérieure reprend exactement les pixels de cle.jpg.
 */
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  COS_B,
  FY,
  KEY_HOLE_CENTER,
  KEY_T,
  MM,
  MM_PER_PX,
  ORIGIN,
  SIL,
  TAG_HOLE_CENTER,
  TAG_T,
  centroid,
  photoToModel,
  photoY,
  planX,
  planZ,
  type Crop,
} from "./data";

type Vec3 = [number, number, number];

/* ── Paramètres de la matière (mm) ── */
const KEY_BEVEL = { h: 0.2, w: 0.2, segments: 2 };
const TAG_BEVEL = { h: 0.9, w: 0.8, segments: 4 };
/** Épaisseur de l'âme qui ferme la rainure (centrée dans l'épaisseur : la rainure existe des deux côtés). */
const GROOVE_WEB = 0.8;
const CREASE = THREE.MathUtils.degToRad(52);

/** Générateur d'UV : projection plane dans la photo (les parois verticales étirent le pixel du bord). */
function photoUV(crop: Crop, level: number) {
  const uv = (sx: number, sy: number) => {
    const z = -sy + ORIGIN.z;
    const x = (sx + ORIGIN.x) / MM_PER_PX;
    const y = photoY(z, level);
    return new THREE.Vector2((x - crop.x) / crop.width, 1 - (y - crop.y) / crop.height);
  };
  return {
    generateTopUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number) {
      return [uv(v[a * 3], v[a * 3 + 1]), uv(v[b * 3], v[b * 3 + 1]), uv(v[c * 3], v[c * 3 + 1])];
    },
    generateSideWallUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number, d: number) {
      return [uv(v[a * 3], v[a * 3 + 1]), uv(v[b * 3], v[b * 3 + 1]), uv(v[c * 3], v[c * 3 + 1]), uv(v[d * 3], v[d * 3 + 1])];
    },
  };
}

/** Polygone de la photo (px) → points du plan de forme (x = X, y = −Z), en mm, origine au centre de l'emprise. */
const shapePoints = (poly: number[][], level: number) =>
  poly.map(([x, y]) => new THREE.Vector2(planX(x) - ORIGIN.x, -(planZ(y, level) - ORIGIN.z)));

interface PlateSpec {
  outer: number[][];
  holes: number[][][];
  /** Rainures : trous traversants refermés par une âme centrale. */
  grooves?: number[][][];
  thickness: number;
  bevel: { h: number; w: number; segments: number };
  crop: Crop;
}

/** Plaque extrudée (X, Y haut, Z vers le spectateur), posée sur Y = 0. */
function buildPlate(spec: PlateSpec): THREE.BufferGeometry {
  const { thickness: T, bevel, crop } = spec;
  const level = T;
  const uvgen = photoUV(crop, level);

  const shape = new THREE.Shape(shapePoints(spec.outer, level));
  for (const h of spec.holes) shape.holes.push(new THREE.Path(shapePoints(h, level)));
  for (const g of spec.grooves ?? []) shape.holes.push(new THREE.Path(shapePoints(g, level)));

  const body = new THREE.ExtrudeGeometry(shape, {
    depth: T - 2 * bevel.h,
    steps: 1,
    curveSegments: 1,
    bevelEnabled: true,
    bevelThickness: bevel.h,
    bevelSize: bevel.w,
    bevelOffset: -bevel.w,
    bevelSegments: bevel.segments,
    UVGenerator: uvgen,
  });
  body.translate(0, 0, bevel.h);
  body.clearGroups();

  const parts: THREE.BufferGeometry[] = [body];
  for (const g of spec.grooves ?? []) {
    const web = new THREE.ExtrudeGeometry(new THREE.Shape(shapePoints(g, level)), {
      depth: GROOVE_WEB,
      steps: 1,
      curveSegments: 1,
      bevelEnabled: false,
      UVGenerator: uvgen,
    });
    web.translate(0, 0, T / 2 - GROOVE_WEB / 2);
    web.clearGroups();
    parts.push(web);
  }
  const merged = parts.length > 1 ? mergeGeometries(parts, false) : body;
  if (!merged) throw new Error("KeyModel : fusion des géométries impossible");
  merged.rotateX(-Math.PI / 2);
  const out = toCreasedNormals(merged, CREASE);
  parts.forEach((p) => p.dispose());
  return out;
}

/* ── Anneau : bague fendue à deux spires ── */

/** Courbe d'un fil de rayon `radius` ; les extrémités sont effilées et plates. */
function buildTube(points: THREE.Vector3[], radius: number, radial = 10): THREE.BufferGeometry {
  const n = points.length;
  const T: THREE.Vector3[] = points.map((_, i) => points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize());
  const N: THREE.Vector3[] = [];
  const B: THREE.Vector3[] = [];
  const ref = Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  N[0] = ref.clone().addScaledVector(T[0], -ref.dot(T[0])).normalize();
  B[0] = new THREE.Vector3().crossVectors(T[0], N[0]);
  const axis = new THREE.Vector3();
  for (let i = 1; i < n; i++) {
    N[i] = N[i - 1].clone();
    axis.crossVectors(T[i - 1], T[i]);
    const len = axis.length();
    if (len > 1e-9) {
      axis.divideScalar(len);
      N[i].applyAxisAngle(axis, Math.asin(Math.min(1, len)));
    }
    B[i] = new THREE.Vector3().crossVectors(T[i], N[i]);
  }

  const taper = (i: number) => {
    const t = Math.min(i, n - 1 - i) / (n - 1);
    const k = THREE.MathUtils.smoothstep(t, 0, 0.022);
    return 0.62 + 0.38 * k;
  };

  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = radius * taper(i);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pos.push(
        points[i].x + r * (c * N[i].x + s * B[i].x),
        points[i].y + r * (c * N[i].y + s * B[i].y),
        points[i].z + r * (c * N[i].z + s * B[i].z),
      );
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial;
      const a = i * radial + j;
      const b = i * radial + j2;
      const c = (i + 1) * radial + j2;
      const d = (i + 1) * radial + j;
      idx.push(a, b, c, a, c, d);
    }
  }
  // bouchons plats
  for (const end of [0, n - 1]) {
    const center = pos.length / 3;
    pos.push(points[end].x, points[end].y, points[end].z);
    const base = end * radial;
    for (let j = 0; j < radial; j++) {
      const j2 = (j + 1) % radial;
      if (end === 0) idx.push(center, base + j2, base + j);
      else idx.push(center, base + j, base + j2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Remonte les points enfouis sous la table le long du rayon de vue (l'image de la photo ne change pas). */
function flattenAlongView(p: THREE.Vector3, floorY: number, soft = 0.6) {
  const x = (floorY - p.y) / FY;
  const t = 0.5 * (x + Math.sqrt(x * x + soft * soft));
  p.y += t * FY;
  p.z += t * COS_B;
  return p;
}

/** Centre de la ligne médiane de l'anneau (mm, repère du modèle), avant aplatissement : pose mesurée sur la photo. */
function ringCenterline(segments = 288): THREE.Vector3[] {
  const r = SIL.ring3d;
  const [cx, cy, cz] = r.center;
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const s = r.gapAngle + t * Math.PI * 4 * (1 - 1e-9);
    const off = r.wire * (t * 2 - 1);
    const c = Math.cos(s) * r.radius;
    const sn = Math.sin(s) * r.radius;
    const p = new THREE.Vector3(
      cx + c * r.u[0] + sn * r.v[0] + off * r.n[0],
      cy + c * r.u[1] + sn * r.v[1] + off * r.n[1],
      cz + c * r.u[2] + sn * r.v[2] + off * r.n[2],
    );
    flattenAlongView(p, r.wire / 2 + 0.02);
    p.x -= ORIGIN.x;
    p.z -= ORIGIN.z;
    out.push(p);
  }
  return out;
}

export interface KeyParts {
  /** Laiton : corps + âme de la rainure. */
  key: THREE.BufferGeometry;
  /** Ivoire. */
  tag: THREE.BufferGeometry;
  /** Acier : deux spires (modèle de référence ; chaque scène en prend une copie, voir `makeRingInstance`). */
  ring: THREE.BufferGeometry;
  /** Positions des sommets de l'anneau au recto et au verso (symétrique par rapport au plan Z = 0), en mètres. */
  ringRecto: Float32Array;
  ringVerso: Float32Array;
  /** Index des triangles de l'anneau : sens direct (recto) et sens inversé (verso, image miroir). */
  ringIndexRecto: Uint32Array;
  ringIndexVerso: Uint32Array;
  /** Points de repère, en mètres (repère du modèle, origine au centre de l'emprise). */
  anchors: { head: Vec3; tagCenter: Vec3; tip: Vec3; keyHole: Vec3; tagHole: Vec3; ringTop: Vec3 };
  /** Boîte englobante au recto, en mètres. */
  bounds: THREE.Box3;
  /** Contours à plat (m) pour l'ombre de contact : clé, porte-clés, ligne médiane de l'anneau. */
  footprint: { key: [number, number][]; tag: [number, number][]; ring: [number, number][] };
}

let cache: KeyParts | null = null;

export function getKeyParts(): KeyParts {
  if (cache) return cache;
  const wire = SIL.ring3d.wire;

  const key = buildPlate({
    outer: SIL.key.outer,
    holes: SIL.key.holes,
    grooves: SIL.key.grooves,
    thickness: KEY_T,
    bevel: KEY_BEVEL,
    crop: SIL.textures.brass.crop,
  });
  const tag = buildPlate({
    outer: SIL.tag.outer,
    holes: SIL.tag.holes,
    thickness: TAG_T,
    bevel: TAG_BEVEL,
    crop: SIL.textures.ivory.crop,
  });

  const lineA = ringCenterline();
  const ring = buildTube(lineA, wire / 2);

  for (const g of [key, tag, ring]) g.scale(MM, MM, MM);
  const recto = Float32Array.from(ring.getAttribute("position").array as ArrayLike<number>);
  const verso = Float32Array.from(recto);
  for (let i = 2; i < verso.length; i += 3) verso[i] = -verso[i];
  const indexRecto = Uint32Array.from(ring.getIndex()!.array as ArrayLike<number>);
  const indexVerso = Uint32Array.from(indexRecto);
  for (let i = 0; i < indexVerso.length; i += 3) {
    const t = indexVerso[i + 1];
    indexVerso[i + 1] = indexVerso[i + 2];
    indexVerso[i + 2] = t;
  }
  ring.computeVertexNormals();

  const [hx, hy] = SIL.key.head.center;
  const [tcx, tcy] = centroid(SIL.tag.outer);
  const m = (p: Vec3): Vec3 => [p[0] * MM, p[1] * MM, p[2] * MM];
  const topPoint = lineA.reduce((a, b) => (b.y > a.y ? b : a));
  const anchors = {
    head: m(photoToModel(hx, hy, KEY_T)),
    tagCenter: m(photoToModel(tcx, tcy, TAG_T)),
    tip: m(photoToModel(SIL.key.axis.tip[0], SIL.key.axis.tip[1], KEY_T)),
    keyHole: m(photoToModel(KEY_HOLE_CENTER[0], KEY_HOLE_CENTER[1], KEY_T)),
    tagHole: m(photoToModel(TAG_HOLE_CENTER[0], TAG_HOLE_CENTER[1], TAG_T)),
    ringTop: m([topPoint.x, topPoint.y, topPoint.z]),
  };

  const bounds = new THREE.Box3();
  for (const g of [key, tag, ring]) {
    g.computeBoundingBox();
    if (g.boundingBox) bounds.union(g.boundingBox);
  }

  const flat = (poly: number[][], level: number): [number, number][] =>
    poly.map(([x, y]) => [(planX(x) - ORIGIN.x) * MM, (planZ(y, level) - ORIGIN.z) * MM]);
  const footprint = {
    key: flat(SIL.key.outer, KEY_T),
    tag: flat(SIL.tag.outer, TAG_T),
    ring: lineA.filter((_, i) => i % 3 === 0).map((p): [number, number] => [p.x * MM, p.z * MM]),
  };

  cache = { key, tag, ring, ringRecto: recto, ringVerso: verso, ringIndexRecto: indexRecto, ringIndexVerso: indexVerso, anchors, bounds, footprint };
  return cache;
}

/** Copie propre de l'anneau pour une scène (la géométrie est déformée pendant le retournement). */
export function makeRingInstance(parts: KeyParts) {
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(Float32Array.from(parts.ringRecto), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const normal = new THREE.BufferAttribute(Float32Array.from(parts.ring.getAttribute("normal").array as ArrayLike<number>), 3);
  normal.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  const indexRecto = new THREE.BufferAttribute(parts.ringIndexRecto, 1);
  const indexVerso = new THREE.BufferAttribute(parts.ringIndexVerso, 1);
  geometry.setIndex(indexRecto);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.008, 0), 0.06);
  return { geometry, position, normal, indexRecto, indexVerso };
}
