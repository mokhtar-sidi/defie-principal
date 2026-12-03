/**
 * Géométries utilitaires partagées (salle Énergie) : fusion, boîtes à UV métriques,
 * dalles chanfreinées, tubes effilés, frondes de palmier…
 * 1 unité = 1 m (taille de maquette). Les UV « métriques » valent des mètres :
 * on règle la répétition d'une texture avec  texture.repeat = 1 / taille_du_motif_en_m.
 */
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const TAU = Math.PI * 2;
export type V3 = [number, number, number];

/** Fusionne des géométries (même jeu d'attributs position / normal / uv) en une seule. */
export function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const wantColor = list.some((g) => g.attributes.color);
  const norm = list.map((g) => {
    const x = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(x.attributes)) {
      if (k !== "position" && k !== "normal" && k !== "uv" && !(wantColor && k === "color")) x.deleteAttribute(k);
    }
    const n = x.attributes.position.count;
    if (!x.attributes.uv) x.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (wantColor && !x.attributes.color) x.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    return x;
  });
  const m = mergeGeometries(norm, false);
  if (!m) throw new Error("fusion de géométries impossible");
  return m;
}

/** Adoucit les normales sous un angle de crête (garde les arêtes franches au-delà). */
export function crease(g: THREE.BufferGeometry, angle = 0.55): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  return toCreasedNormals(src, angle);
}

/** Boîte dont les UV sont en mètres (par face), avec décalage aléatoire pour casser la répétition. */
export function box(w: number, h: number, d: number, p: V3 = [0, 0, 0], opt: { off?: number; rot?: V3 } = {}): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const sizes = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  const o = opt.off ?? 0;
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * sizes[f][0] + o * (f + 1) * 0.173, uv.getY(k) * sizes[f][1] + o * (f + 1) * 0.291);
    }
  }
  if (opt.rot) {
    g.rotateX(opt.rot[0]);
    g.rotateY(opt.rot[1]);
    g.rotateZ(opt.rot[2]);
  }
  g.translate(p[0], p[1], p[2]);
  return g;
}

/**
 * Recalcule les UV par projection « monde » sur l'axe dominant de la normale (murs continus, hauteur = v).
 * `scale` = 1 / taille du motif en mètres ; chaque orientation reçoit un décalage pour casser la répétition.
 */
export function worldUV(g: THREE.BufferGeometry, scale = 1): THREE.BufferGeometry {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  let uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    g.setAttribute("uv", uv);
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u: number;
    let v: number;
    let face: number;
    if (az >= ax && az >= ay) {
      u = x;
      v = y;
      face = nor.getZ(i) > 0 ? 0 : 1;
    } else if (ax >= ay) {
      u = z;
      v = y;
      face = nor.getX(i) > 0 ? 2 : 3;
    } else {
      u = x;
      v = z;
      face = nor.getY(i) > 0 ? 4 : 5;
    }
    uv.setXY(i, (u + face * 0.37 / scale) * scale, v * scale);
  }
  uv.needsUpdate = true;
  return g;
}

/** Cylindre vertical (axe Y) posé à p, UV standard. */
export function cyl(rTop: number, rBot: number, h: number, p: V3 = [0, 0, 0], radial = 12, rot?: V3): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, radial, 1);
  if (rot) {
    g.rotateX(rot[0]);
    g.rotateY(rot[1]);
    g.rotateZ(rot[2]);
  }
  g.translate(p[0], p[1], p[2]);
  return g;
}

/** Rectangle à coins arrondis, centré en (cx, cy). */
export function rrShape(w: number, d: number, r: number, cx = 0, cy = 0): THREE.Shape {
  const s = new THREE.Shape();
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - d / 2;
  const y1 = cy + d / 2;
  const k = Math.max(0, Math.min(r, w / 2, d / 2));
  if (k < 1e-6) {
    s.moveTo(x0, y0);
    s.lineTo(x1, y0);
    s.lineTo(x1, y1);
    s.lineTo(x0, y1);
    s.closePath();
    return s;
  }
  s.moveTo(x0 + k, y0);
  s.lineTo(x1 - k, y0);
  s.absarc(x1 - k, y0 + k, k, -Math.PI / 2, 0, false);
  s.lineTo(x1, y1 - k);
  s.absarc(x1 - k, y1 - k, k, 0, Math.PI / 2, false);
  s.lineTo(x0 + k, y1);
  s.absarc(x0 + k, y1 - k, k, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + k);
  s.absarc(x0 + k, y0 + k, k, Math.PI, Math.PI * 1.5, false);
  return s;
}

export function circlePath(r: number, cx = 0, cy = 0, n = 24): THREE.Path {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, TAU, true);
  void n;
  return p;
}

/**
 * Dalle chanfreinée posée sur y = 0 (centrée en XZ) : largeur w (x), profondeur d (z), hauteur h.
 * `b` = chanfrein, `r` = rayon des angles verticaux. UV métriques (x, z).
 */
export function slab(w: number, d: number, h: number, r = 0.004, b = 0.0018, holes: THREE.Path[] = [], seg = 2): THREE.BufferGeometry {
  const shape = rrShape(w - 2 * b, d - 2 * b, Math.max(r - b, 1e-4));
  shape.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(h - 2 * b, 1e-5),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: seg,
    steps: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return crease(g, 0.55);
}

/** Cadre rectangulaire (anneau) à section chanfreinée : extérieur w×d, largeur de bande bw, hauteur h, base y = 0. */
export function frameRing(w: number, d: number, bw: number, h: number, r = 0.004, b = 0.0008, seg = 2): THREE.BufferGeometry {
  const shape = rrShape(w - 2 * b, d - 2 * b, Math.max(r - b, 1e-4));
  shape.holes.push(rrShape(w - 2 * bw + 2 * b, d - 2 * bw + 2 * b, Math.max(r - bw, 1e-4)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(h - 2 * b, 1e-5),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: seg,
    steps: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  return crease(g, 0.55);
}

/** Tube effilé le long d'une courbe (tronc, tige…) : rayon = radius(t), t ∈ [0,1]. UV (tour, longueur). */
export function taperTube(path: THREE.Curve<THREE.Vector3>, radius: (t: number) => number, seg = 10, radial = 7): THREE.BufferGeometry {
  const frames = path.computeFrenetFrames(seg, false);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    path.getPointAt(t, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radius(t);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const nx = c * N.x + s * B.x;
      const ny = c * N.y + s * B.y;
      const nz = c * N.z + s * B.z;
      pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz);
      nor.push(nx, ny, nz);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/**
 * Fronde de palmier : ruban arqué en V (la texture alpha dessine les folioles).
 * Repère local : x = direction de la fronde, y = haut, z = largeur. UV : u le long, v en travers.
 * y(s) = len · (rise·s − droop·s²)
 */
export function frond(len: number, wid: number, segs = 7, rise = 0.6, droop = 0.9, fold = 0.18): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const x = len * s;
    const y = len * (rise * s - droop * s * s);
    // largeur : s'évase puis se resserre légèrement vers la pointe
    const wv = wid * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, s * 1.15 + 0.05))) * (1 - 0.35 * s * s);
    for (let k = -1; k <= 1; k++) {
      pos.push(x, y + fold * wv * Math.abs(k) * (1 - 0.5 * s), (k * wv) / 2);
      uv.push(s, (k + 1) / 2);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < 2; k++) {
      const a = i * 3 + k;
      const b = a + 3;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Transforme une géométrie par une matrice composée (position, rotation Euler XYZ, échelle). */
export function xf(g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1): THREE.BufferGeometry {
  const sc = typeof s === "number" ? ([s, s, s] as V3) : s;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], "XYZ")),
    new THREE.Vector3(...sc),
  );
  g.applyMatrix4(m);
  return g;
}

/** Applique une couleur de sommet uniforme (pour fusionner des pièces de teintes différentes). */
export function tint(g: THREE.BufferGeometry, hex: string, jitter = 0, seed = 1): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  let a = seed;
  for (let i = 0; i < n; i++) {
    a = (a * 16807) % 2147483647;
    const j = 1 + (jitter * ((a / 2147483647) * 2 - 1));
    arr[i * 3] = c.r * j;
    arr[i * 3 + 1] = c.g * j;
    arr[i * 3 + 2] = c.b * j;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Nombre de triangles d'une géométrie (diagnostic). */
export function triCount(g: THREE.BufferGeometry): number {
  return (g.index ? g.index.count : g.attributes.position.count) / 3;
}
