/**
 * Géométries de la maquette au trait, lieu par lieu (hall, ailes, porche, site).
 * Toutes les formes sont construites en coordonnées locales d'aile (u le long de l'axe, v latéral) puis posées par rotation.
 * Retour : faces (coque translucide), arêtes encre, dalle opaque, détails en lignes (laiton / indigo), éléments opaques colorés.
 */
import * as THREE from "three";
import { MAQUETTE } from "@/components/three/museumLayout";
import type { SalleSlug } from "@/data/collection";
import { cadran, landmarkOf, type Seg } from "../objects";
import { circleSegs } from "../objects/util";
import {
  BASE_R,
  BASE_TOP,
  CANOPY,
  DOME_RISE,
  ENTRY_HALF,
  END_WINDOW_V,
  FIGURES,
  HALL_H,
  HALL_IN,
  HALL_OUT,
  LANDMARK_U,
  PLANTERS,
  PORCH_H,
  PORCH_HALF,
  PORCH_ROOF_Z0,
  PORCH_WALL_X,
  PORCH_Z,
  PORCH_Z0,
  PORTAL_HALF,
  PORTAL_SPRING,
  PORTALS,
  SLAB,
  T,
  TREES,
  WINDOW_U,
  WING_END,
  WING_H,
  WING_HALF,
  WING_U_OUT,
  WING_V_OUT,
  hallWallPolygons,
  wingLink,
  wingFar,
  wingLoop,
  wingWallU,
  type Pt,
} from "../layout";
import { Drawing, box, circlePoints, cyl, prism, quad, ribbonTris, tris, INK } from "./kit";

export interface PlaceGeo {
  /** Coque translucide (teintée au survol). */
  faces: THREE.BufferGeometry | null;
  /** Arêtes encre de la coque. */
  edges: THREE.BufferGeometry | null;
  /** Dalle opaque + son contour. */
  floor: THREE.BufferGeometry | null;
  floorLines: THREE.BufferGeometry | null;
  /** Détails en lignes. */
  brass: THREE.BufferGeometry | null;
  indigo: THREE.BufferGeometry | null;
  /** Éléments opaques colorés (couleurs cuites) + leurs arêtes. */
  solid: THREE.BufferGeometry | null;
  solidEdges: THREE.BufferGeometry | null;
  /** Traits laiton posés sur les éléments opaques (cellules, croisillons) : toujours nets. */
  solidBrass: THREE.BufferGeometry | null;
  /** Ruban de sélection au sol (vert vif sur liseré encre), visible seulement quand le lieu est sélectionné. */
  ring: THREE.BufferGeometry | null;
}

const LIME = "#bef264";
/** Ruban vert vif cerné d'un liseré encre, posé sur le socle autour d'un chemin (la règle d'or : sélection seulement). */
function selectionRing(paths: { pts: readonly Pt[]; closed: boolean }[]): THREE.BufferGeometry {
  const d = new Drawing();
  const y = BASE_TOP + 0.016;
  const ink: number[] = [];
  const lime: number[] = [];
  for (const { pts: p, closed } of paths) {
    ink.push(...ribbonTris(p, 0.62, y, closed));
    lime.push(...ribbonTris(p, 0.46, y + 0.008, closed));
  }
  d.solid(tris(ink), { color: INK, strength: 0, threshold: false });
  d.solid(tris(lime), { color: LIME, strength: 0, threshold: false });
  return d.faceGeometry()!;
}

const V3 = (x: number, y: number, z: number) => [x, y, z] as const;
const WING_END_IN = WING_U_OUT - T;
const IVORY_FLOOR = "#f1ecdc";

/* ───────────── huisserie à arc (bloc plein percé d'un arc) ───────────── */
/** Repère local : radial = +x, latéral = z, haut = y ; centré en x = 0. */
function portalBlock(outerHalf: number, height: number, inner: number, spring: number, depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-outerHalf, 0);
  s.lineTo(-inner, 0);
  s.lineTo(-inner, spring);
  s.absarc(0, spring, inner, Math.PI, 0, true);
  s.lineTo(inner, 0);
  s.lineTo(outerHalf, 0);
  s.lineTo(outerHalf, height);
  s.lineTo(-outerHalf, height);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

function finish(d: Drawing) {
  return { faces: d.faceGeometry(), lines: d.lineGeometry() };
}

/* ───────────── fenêtres à croisillons (lignes) ───────────── */
function windowSegments(out: Seg[], c: number, face: "side" | "end", fixed: number, w: number, y0: number, h: number) {
  const P = (a: number, y: number) => (face === "side" ? V3(a, y, fixed) : V3(fixed, y, a));
  const a0 = c - w / 2;
  const a1 = c + w / 2;
  const y1 = y0 + h;
  const ym = y0 + h * 0.58;
  out.push(P(a0, y0), P(a1, y0), P(a1, y0), P(a1, y1), P(a1, y1), P(a0, y1), P(a0, y1), P(a0, y0), P(c, y0), P(c, y1), P(a0, ym), P(a1, ym));
}

/* ───────────── toits propres à chaque aile ───────────── */
const U0 = HALL_OUT + 0.1;

function sawtooth(d: Drawing, brass: Seg[], indigo: Seg[]) {
  const n = 5;
  const rise = 1.1;
  const V = WING_V_OUT;
  const H = WING_H;
  const L = (WING_U_OUT - U0) / n;
  const t: number[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = U0 + i * L;
    const x1 = x0 + L;
    t.push(...quad([x0, H, -V], [x1, H + rise, -V], [x1, H + rise, V], [x0, H, V])); // pente (panneaux)
    t.push(...quad([x1, H, -V], [x1, H + rise, -V], [x1, H + rise, V], [x1, H, V])); // dent vitrée
    t.push(x0, H, -V, x1, H + rise, -V, x1, H, -V); // pignon
    t.push(x0, H, V, x1, H, V, x1, H + rise, V);
    // quadrillage des cellules photovoltaïques
    for (let k = 1; k <= 3; k++) {
      const s = k / 4;
      indigo.push(V3(x0 + s * L, H + s * rise, -V), V3(x0 + s * L, H + s * rise, V));
    }
    for (let k = 1; k <= 5; k++) {
      const v = -V + (k * 2 * V) / 6;
      indigo.push(V3(x0, H, v), V3(x1, H + rise, v));
    }
  }
  d.solid(tris(t), { threshold: 25, twoSided: true });
  d.solid(prism(wingLink(U0, V), H - 0.06, H + 0.06), { threshold: 30 });
  void brass;
}

function vault(d: Drawing, brass: Seg[], segs: number) {
  const rise = 1.5;
  const V = WING_V_OUT;
  const H = WING_H;
  const u1 = WING_U_OUT;
  const t: number[] = [];
  const pv = (k: number) => [V * Math.cos((Math.PI * k) / segs), H + rise * Math.sin((Math.PI * k) / segs)] as const;
  for (let k = 0; k < segs; k++) {
    const [v0, y0] = pv(k);
    const [v1, y1] = pv(k + 1);
    t.push(...quad([U0, y0, v0], [u1, y0, v0], [u1, y1, v1], [U0, y1, v1]));
    for (const u of [U0, u1]) t.push(u, H, 0, u, y0, v0, u, y1, v1); // tympans
  }
  d.solid(tris(t), { threshold: 25, twoSided: true });
  d.solid(prism(wingLink(U0, V), H - 0.06, H + 0.06), { threshold: 30 });
  // nervures de la verrière + pannes
  const ribs = 7;
  for (let j = 0; j <= ribs; j++) {
    const u = U0 + ((u1 - U0) * j) / ribs;
    for (let k = 0; k < segs; k++) {
      const [v0, y0] = pv(k);
      const [v1, y1] = pv(k + 1);
      brass.push(V3(u, y0 + 0.012, v0), V3(u, y1 + 0.012, v1));
    }
  }
  for (const k of [Math.round(segs * 0.25), Math.round(segs * 0.5), Math.round(segs * 0.75)]) {
    const [v, y] = pv(k);
    brass.push(V3(U0, y + 0.012, v), V3(u1, y + 0.012, v));
  }
}

function gable(d: Drawing, brass: Seg[]) {
  const V = WING_V_OUT;
  const Vo = V + 0.3;
  const H = WING_H;
  const He = H - 0.05;
  const Hr = H + 1.5;
  const u1 = WING_U_OUT + 0.25;
  const t: number[] = [];
  t.push(...quad([U0, He, -Vo], [u1, He, -Vo], [u1, Hr, 0], [U0, Hr, 0]));
  t.push(...quad([U0, He, Vo], [U0, Hr, 0], [u1, Hr, 0], [u1, He, Vo]));
  t.push(U0, H, -V, U0, Hr, 0, U0, H, V);
  t.push(WING_U_OUT, H, -V, WING_U_OUT, H, V, WING_U_OUT, Hr, 0);
  d.solid(tris(t), { threshold: 25, twoSided: true });
  d.solid(prism(wingLink(U0, V), H - 0.06, H + 0.06), { threshold: 30 });
  // lanterneau de faîtage
  d.solid(box(5.4, 0.36, 0.7, [(U0 + u1) / 2, Hr + 0.18, 0]), { threshold: 30 });
  // chevrons
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const u = U0 + 0.3 + ((u1 - U0 - 0.6) * i) / n;
    brass.push(V3(u, He + 0.01, -Vo + 0.002), V3(u, Hr + 0.01, -0.2), V3(u, He + 0.01, Vo - 0.002), V3(u, Hr + 0.01, 0.2));
  }
}

/** Dalle de toit plate qui recouvre tout l'aile (murs et vide), pour les toits-terrasses. */
function flatSlab(d: Drawing, low: boolean) {
  d.solid(prism(wingLoop(T, low ? 6 : 14), WING_H - 0.1, WING_H + 0.1), { threshold: 30 });
}

/** Salle Numérique et IA : toit-terrasse de data center — circuits imprimés gravés, baies de refroidissement, mât et parabole. */
function terrasse(d: Drawing, brass: Seg[], indigo: Seg[], low: boolean) {
  flatSlab(d, low);
  const y = WING_H + 0.1;
  const V = WING_HALF - 0.35;
  const u0 = U0 + 0.6;
  const u1 = WING_END - 0.6;
  // pistes du circuit : bus parallèles avec un coude à 45°, pastilles aux extrémités
  const lanes = 9;
  for (let k = 0; k < lanes; k++) {
    const v = -V + (2 * V * k) / (lanes - 1);
    const s = k % 2 ? 1 : -1;
    const m = u0 + (u1 - u0) * (0.3 + 0.4 * ((k * 5) % 7) / 6);
    const jog = Math.min(0.55, V - Math.abs(v));
    const dv = s * Math.max(0.18, jog);
    const P = (u: number, vv: number) => V3(u, y + 0.006, vv);
    indigo.push(P(u0, v), P(m - 0.3, v), P(m - 0.3, v), P(m + 0.1, v + dv), P(m + 0.1, v + dv), P(u1, v + dv));
    for (const [u, vv] of [
      [u0, v],
      [u1, v + dv],
    ] as const) {
      indigo.push(P(u - 0.07, vv - 0.07), P(u + 0.07, vv - 0.07), P(u + 0.07, vv - 0.07), P(u + 0.07, vv + 0.07), P(u + 0.07, vv + 0.07), P(u - 0.07, vv + 0.07), P(u - 0.07, vv + 0.07), P(u - 0.07, vv - 0.07));
    }
  }
  // baies de refroidissement, ventilateurs en laiton
  for (const [u, v] of [
    [9.5, -1.55],
    [9.5, 1.55],
    [12.7, -1.55],
    [12.7, 1.55],
  ] as const) {
    d.solid(box(1.15, 0.5, 0.95, [u, y + 0.25, v]), { color: "#e7e1ce", strength: 0.22, threshold: 30 });
    circleSegs(brass, u, y + 0.504, v, 0.3, low ? 12 : 22);
  }
  // mât d'antennes à traverses et parabole inclinée vers le ciel
  const mu = WING_END - 0.9;
  d.solid(cyl(0.045, 0.07, 2.3, 8, [mu, y + 1.15, 0]), { color: "#cfc9b5", strength: 0.24, threshold: false });
  for (const [h, w] of [
    [2.05, 0.9],
    [1.65, 0.7],
    [1.3, 0.5],
  ] as const)
    d.solid(box(0.05, 0.05, w, [mu, y + h, 0]), { color: "#cfc9b5", strength: 0.2, threshold: false });
  const dish = new THREE.SphereGeometry(0.55, low ? 12 : 22, low ? 4 : 8, 0, Math.PI * 2, Math.PI - 0.95, 0.95);
  dish.rotateZ(-0.7);
  dish.translate(U0 + 1.9, y + 0.95, -1.9);
  d.solid(cyl(0.05, 0.07, 0.7, 8, [U0 + 1.9, y + 0.35, -1.9]), { color: "#cfc9b5", strength: 0.24, threshold: false });
  d.solid(dish, { color: "#f1ecdc", strength: 0.3, threshold: false, smooth: true, twoSided: true });
}

/** Salle Espace et univers : toit-terrasse surmonté d'une coupole d'observatoire à fente, au-dessus du télescope. */
function observatoire(d: Drawing, brass: Seg[], indigo: Seg[], low: boolean) {
  flatSlab(d, low);
  const y = WING_H + 0.1;
  const u = LANDMARK_U;
  const Rd = 2.1;
  const base = y + 0.35;
  d.solid(cyl(2.25, 2.32, 0.35, low ? 28 : 48, [u, y + 0.175, 0]), { threshold: 30 });
  const dome = new THREE.SphereGeometry(Rd, low ? 24 : 44, low ? 6 : 12, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.translate(u, base, 0);
  d.solid(dome, { threshold: 30, smooth: true, twoSided: true });
  // nervures de la coupole
  const mer = low ? 8 : 16;
  for (let j = 0; j < mer; j++) {
    const psi = (j / mer) * Math.PI * 2;
    const m = 7;
    for (let i = 0; i < m; i++) {
      const f0 = ((Math.PI / 2) * i) / m;
      const f1 = ((Math.PI / 2) * (i + 1)) / m;
      const R = Rd * 1.004;
      brass.push(V3(u + R * Math.sin(f0) * Math.cos(psi), base + R * Math.cos(f0), R * Math.sin(f0) * Math.sin(psi)), V3(u + R * Math.sin(f1) * Math.cos(psi), base + R * Math.cos(f1), R * Math.sin(f1) * Math.sin(psi)));
    }
  }
  // fente d'observation : deux traits indigo qui passent au zénith, dans le plan de l'axe de l'aile
  for (const z0 of [-0.3, 0.3]) {
    const rho = Math.sqrt(Rd * Rd - z0 * z0) * 1.006;
    const n = low ? 12 : 24;
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (Math.PI * i) / n;
      const a1 = -Math.PI / 2 + (Math.PI * (i + 1)) / n;
      indigo.push(V3(u + rho * Math.sin(a0), base + rho * Math.cos(a0), z0), V3(u + rho * Math.sin(a1), base + rho * Math.cos(a1), z0));
    }
  }
}

type Roof = (d: Drawing, brass: Seg[], indigo: Seg[], low: boolean) => void;

/** Toit propre à chaque salle ; une salle sans toit dédié reçoit un toit à deux pans avec lanterneau. */
const ROOFS: Partial<Record<SalleSlug, Roof>> = {
  numerique: terrasse,
  espace: observatoire,
  sante: (d, brass, _indigo, low) => vault(d, brass, low ? 12 : 22),
  energie: sawtooth,
};

const ROOF_DEFAULT: Roof = (d, b) => gable(d, b);

/* ───────────── aile ───────────── */
export function buildWing(slug: SalleSlug, low: boolean): PlaceGeo {
  const shell = new Drawing();
  const floorD = new Drawing();
  const solid = new Drawing();
  const brass: Seg[] = [];
  const indigo: Seg[] = [];
  const solidBrass: Seg[] = [];

  shell.solid(prism(wingWallU(), SLAB, WING_H), { threshold: 30 });
  (ROOFS[slug] ?? ROOF_DEFAULT)(shell, brass, indigo, low);

  // fenêtres à croisillons : faces extérieures et intérieures des murs latéraux, deux fenêtres au fond
  for (const sgn of [-1, 1]) {
    for (const u of WINDOW_U) {
      windowSegments(brass, u, "side", sgn * (WING_V_OUT + 0.012), 1.2, 1.05, 1.45);
      windowSegments(brass, u, "side", sgn * (WING_HALF - 0.012), 1.2, 1.05, 1.45);
    }
  }
  for (const v of END_WINDOW_V) {
    windowSegments(brass, v, "end", WING_U_OUT + 0.012, 1.5, 1.05, 1.45);
    windowSegments(brass, v, "end", WING_END_IN - 0.012, 1.5, 1.05, 1.45);
  }

  landmarkOf(slug)({ solid, brass: solidBrass });

  const loop = wingLoop(T, low ? 6 : 14);
  floorD.solid(prism(loop, BASE_TOP, SLAB), { threshold: false, color: IVORY_FLOOR, strength: 0.06 });
  floorD.polyline([...loop, loop[0]].map(([x, z]) => V3(x, SLAB + 0.004, z)));

  const s = finish(shell);
  const f = finish(floorD);
  const so = finish(solid);
  return {
    faces: s.faces,
    edges: s.lines,
    floor: f.faces,
    floorLines: f.lines,
    brass: linesOf(brass),
    indigo: linesOf(indigo),
    solid: so.faces,
    solidEdges: so.lines,
    solidBrass: linesOf(solidBrass),
    ring: selectionRing([{ pts: wingFar(T + 0.26, HALL_OUT), closed: false }]),
  };
}

function linesOf(pts: Seg[]): THREE.BufferGeometry | null {
  return pts.length ? new Drawing().segments(pts).lineGeometry() : null;
}

/* ───────────── hall ───────────── */
export function buildHall(low: boolean): PlaceGeo {
  const shell = new Drawing();
  const brass: Seg[] = [];
  const floorD = new Drawing();
  const solid = new Drawing();
  const solidBrass: Seg[] = [];

  for (const poly of hallWallPolygons(low ? 14 : 28)) shell.solid(prism(poly, SLAB, HALL_H), { threshold: 30 });

  // huisseries en laiton autour de chaque passage (cadre plus épais que le mur : chambranle)
  const uMin = Math.sqrt(HALL_IN * HALL_IN - PORTAL_HALF * PORTAL_HALF) - 0.02;
  const uMax = HALL_OUT + 0.02;
  const portalLines = new Drawing();
  for (const p of PORTALS) {
    const g = portalBlock(PORTAL_HALF, HALL_H, p.inner, PORTAL_SPRING, uMax - uMin);
    g.translate((uMin + uMax) / 2, SLAB, 0);
    g.rotateY(-p.angle);
    shell.solid(g, { color: "#ead9a6", threshold: false, strength: 0.18 });
    portalLines.edges(g, 30);
  }

  // coupole : calotte sphérique + nervures
  const a = HALL_OUT;
  const Rs = (a * a + DOME_RISE * DOME_RISE) / (2 * DOME_RISE);
  const phiMax = Math.asin(a / Rs);
  const dome = new THREE.SphereGeometry(Rs, low ? 36 : 72, low ? 8 : 16, 0, Math.PI * 2, 0, phiMax);
  dome.translate(0, HALL_H + DOME_RISE - Rs, 0);
  shell.solid(dome, { threshold: 30, smooth: true, twoSided: true });
  const yOff = HALL_H + DOME_RISE - Rs;
  const meridians = low ? 10 : 20;
  for (let j = 0; j < meridians; j++) {
    const psi = (j / meridians) * Math.PI * 2;
    const m = 8;
    for (let i = 0; i < m; i++) {
      const f0 = (phiMax * i) / m;
      const f1 = (phiMax * (i + 1)) / m;
      brass.push(V3(Rs * 1.002 * Math.sin(f0) * Math.cos(psi), Rs * 1.002 * Math.cos(f0) + yOff, Rs * 1.002 * Math.sin(f0) * Math.sin(psi)), V3(Rs * 1.002 * Math.sin(f1) * Math.cos(psi), Rs * 1.002 * Math.cos(f1) + yOff, Rs * 1.002 * Math.sin(f1) * Math.sin(psi)));
    }
  }
  for (const k of [0.4, 0.75]) {
    const pts = circlePoints(Rs * 1.002 * Math.sin(phiMax * k), Rs * 1.002 * Math.cos(phiMax * k) + yOff, low ? 40 : 80);
    for (let i = 0; i < pts.length; i++) brass.push(pts[i], pts[(i + 1) % pts.length]);
  }

  // lanterne au sommet de la coupole
  const topY = HALL_H + DOME_RISE;
  shell.solid(cyl(0.95, 1.05, 0.55, 28, [0, topY + 0.18, 0]), { threshold: 30 });
  shell.solid(cyl(0.05, 1.12, 0.5, 28, [0, topY + 0.7, 0]), { threshold: 30 });

  // le cadran 2006 → 2046 : un anneau sur socle, cinquante encoches (33 réelles en laiton, 17 imaginées en pointillé)
  cadran({ solid, brass: solidBrass });

  // dallage + incrustations
  floorD.solid(cyl(HALL_OUT, HALL_OUT, SLAB - BASE_TOP, low ? 48 : 96, [0, (SLAB + BASE_TOP) / 2, 0]), { threshold: false, color: IVORY_FLOOR, strength: 0.06 });
  const ring = (r: number) => {
    const pts = circlePoints(r, SLAB + 0.004, 96);
    for (let i = 0; i < pts.length; i++) brass.push(pts[i], pts[(i + 1) % pts.length]);
  };
  ring(HALL_IN - 0.45);
  ring(5.5);
  ring(3.4);
  // allées de laiton qui mènent du cadran à chaque passage (ailes et entrée)
  const yl = SLAB + 0.004;
  for (const p of PORTALS) {
    const c = Math.cos(p.angle);
    const sn = Math.sin(p.angle);
    for (const sgn of [-1, 1]) {
      const v = sgn * (p.inner - 0.55);
      brass.push(V3(3.4 * c - v * sn, yl, 3.4 * sn + v * c), V3(7.0 * c - v * sn, yl, 7.0 * sn + v * c));
    }
  }
  floorD.polyline(circlePoints(HALL_OUT - 0.02, SLAB + 0.004, 96), true);

  const s = finish(shell);
  const f = finish(floorD);
  const so = finish(solid);
  // traits laiton = lignes de détail + contour des huisseries
  const brassGeo = mergeLines([linesOf(brass), portalLines.lineGeometry()]);
  const ringPts = circlePoints(HALL_OUT + 0.26, 0, low ? 64 : 120).map(([x, , z]) => [x, z] as Pt);
  return { faces: s.faces, edges: s.lines, floor: f.faces, floorLines: f.lines, brass: brassGeo, indigo: null, solid: so.faces, solidEdges: so.lines, solidBrass: linesOf(solidBrass), ring: selectionRing([{ pts: ringPts, closed: true }]) };
}

function mergeLines(list: (THREE.BufferGeometry | null)[]): THREE.BufferGeometry | null {
  const arrays = list.filter((g): g is THREE.BufferGeometry => !!g).map((g) => g.getAttribute("position").array as Float32Array);
  if (!arrays.length) return null;
  const all = new Float32Array(arrays.reduce((s, a) => s + a.length, 0));
  let o = 0;
  for (const a of arrays) {
    all.set(a, o);
    o += a.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(all, 3));
  return g;
}

/* ───────────── porche : porte verte patinée, huisserie laiton, auvent de panneaux ───────────── */
export function buildPorch(low: boolean): PlaceGeo {
  const shell = new Drawing();
  const solid = new Drawing();
  const brass: Seg[] = [];
  const solidBrass: Seg[] = [];
  const wallX = PORCH_WALL_X;
  const z0 = PORCH_Z0;
  const roofZ0 = PORCH_ROOF_Z0;
  const zFace = PORCH_Z + 0.25; // face avant de la façade
  const zIn = PORCH_Z - 0.25; // face arrière de la façade
  const SPRING = 1.85;
  const FRONT_H = PORCH_H + 0.7;

  // murs latéraux du sas
  for (const sgn of [-1, 1]) {
    const xa = sgn * PORCH_HALF;
    const xb = sgn * wallX;
    shell.solid(
      prism(
        [
          [Math.min(xa, xb), z0],
          [Math.max(xa, xb), z0],
          [Math.max(xa, xb), zFace],
          [Math.min(xa, xb), zFace],
        ],
        SLAB,
        PORCH_H,
      ),
      { threshold: 30 },
    );
  }
  // toit plat du sas (s'arrête derrière la façade, qui le dépasse en acrotère)
  shell.solid(
    prism(
      [
        [-wallX, roofZ0],
        [wallX, roofZ0],
        [wallX, zIn + 0.02],
        [-wallX, zIn + 0.02],
      ],
      PORCH_H,
      PORCH_H + 0.14,
    ),
    { threshold: 30 },
  );
  // façade percée d'un arc, cadre laiton
  const front = portalBlock(wallX, FRONT_H, ENTRY_HALF, SPRING, zFace - zIn);
  front.translate(PORCH_Z, SLAB, 0);
  front.rotateY(-Math.PI / 2);
  shell.solid(front, { color: "#ead9a6", threshold: false, strength: 0.18 });
  const frontLines = new Drawing().edges(front, 30).lineGeometry();

  // porte verte patinée : deux vantaux à panneaux, imposte en éventail, poignées en laiton, seuil
  const zD = PORCH_Z - 0.06;
  const zf = zD + 0.045;
  const leafW = ENTRY_HALF - 0.04;
  for (const sgn of [-1, 1]) {
    const cx = sgn * (leafW / 2 + 0.02);
    solid.solid(box(leafW, SPRING, 0.08, [cx, SLAB + SPRING / 2, zD]), { color: MAQUETTE.porte, strength: 0.16 });
    const rect = (xa: number, xb: number, ya: number, yb: number) => solidBrass.push(V3(xa, SLAB + ya, zf), V3(xb, SLAB + ya, zf), V3(xb, SLAB + ya, zf), V3(xb, SLAB + yb, zf), V3(xb, SLAB + yb, zf), V3(xa, SLAB + yb, zf), V3(xa, SLAB + yb, zf), V3(xa, SLAB + ya, zf));
    const xa = cx - leafW / 2 + 0.12;
    const xb = cx + leafW / 2 - 0.12;
    rect(xa, xb, 0.14, 0.82);
    rect(xa, xb, 0.98, SPRING - 0.12);
    solid.solid(new THREE.SphereGeometry(0.065, 10, 8).translate(sgn * 0.17, SLAB + 1.0, zD + 0.09), { color: MAQUETTE.laiton, threshold: false, strength: 0.3, smooth: true });
  }
  const R = ENTRY_HALF - 0.04;
  const trans = new THREE.Shape();
  trans.moveTo(-R, 0);
  trans.absarc(0, 0, R, Math.PI, 0, true);
  trans.closePath();
  const transGeo = new THREE.ShapeGeometry(trans, 24);
  transGeo.translate(0, SLAB + SPRING, zD);
  solid.solid(transGeo, { color: "#5f9a84", strength: 0.1, twoSided: true });
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * Math.PI;
    solidBrass.push(V3(0, SLAB + SPRING, zf), V3(R * Math.cos(a), SLAB + SPRING + R * Math.sin(a), zf));
  }
  solid.solid(box(ENTRY_HALF * 2 + 0.6, 0.05, 0.8, [0, SLAB + 0.025, PORCH_Z + 0.34]), { color: "#e4dcc6", strength: 0.1 });

  // auvent de panneaux photovoltaïques sur poteaux d'acier (comme dans la cour de la photographie)
  const { half, zBack, zFront, yBack, yFront } = CANOPY;
  const rows = 2;
  const cols = 2;
  const pw = (half * 2) / cols;
  const pd = (zFront - zBack) / rows;
  const tilt = Math.atan2(yBack - yFront, zFront - zBack); // pente descendante vers le visiteur
  const slope = Math.tan(tilt);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -half + pw * (c + 0.5);
      const cz = zBack + pd * (r + 0.5);
      const cy = yBack + ((yFront - yBack) * (r + 0.5)) / rows;
      const g = new THREE.BoxGeometry(pw - 0.08, 0.07, pd - 0.08);
      g.rotateX(tilt);
      g.translate(cx, cy, cz);
      solid.solid(g, { color: "#34377a", strength: 0.32 });
      // cellules (traits laiton sur la face supérieure)
      const hx = (pw - 0.08) / 2;
      const hz = (pd - 0.08) / 2;
      const yAt = (zz: number) => cy - (zz - cz) * slope + 0.04;
      for (let k = 1; k < 4; k++) {
        const x = cx - hx + (k * 2 * hx) / 4;
        solidBrass.push(V3(x, yAt(cz - hz), cz - hz), V3(x, yAt(cz + hz), cz + hz));
      }
      for (let k = 1; k < 3; k++) {
        const zz = cz - hz + (k * 2 * hz) / 3;
        solidBrass.push(V3(cx - hx, yAt(zz), zz), V3(cx + hx, yAt(zz), zz));
      }
    }
  }
  const beamY = (yBack + yFront) / 2 - 0.1;
  for (const sx of [-1, 1]) {
    for (const [pz, yTop] of [
      [zBack + 0.15, yBack - 0.07],
      [zFront - 0.15, yFront - 0.07],
    ] as const) {
      solid.solid(box(0.1, yTop - SLAB, 0.1, [sx * (half - 0.15), SLAB + (yTop - SLAB) / 2, pz]), { color: "#e4dcc6", strength: 0.12 });
    }
    solid.solid(box(0.08, 0.1, zFront - zBack, [sx * (half - 0.15), beamY, (zFront + zBack) / 2], [tilt, 0, 0]), { color: "#e4dcc6", strength: 0.1, threshold: 30 });
  }
  void low;

  const s = finish(shell);
  const so = finish(solid);
  return {
    faces: s.faces,
    edges: s.lines,
    floor: null,
    floorLines: null,
    brass: mergeLines([linesOf(brass), frontLines]),
    indigo: null,
    solid: so.faces,
    solidEdges: so.lines,
    solidBrass: linesOf(solidBrass),
    ring: selectionRing([
      {
        pts: [
          [-(wallX + 0.26), Math.sqrt(HALL_OUT * HALL_OUT - (wallX + 0.26) ** 2) + 0.1],
          [-(wallX + 0.26), zFace + 0.26],
          [wallX + 0.26, zFace + 0.26],
          [wallX + 0.26, Math.sqrt(HALL_OUT * HALL_OUT - (wallX + 0.26) ** 2) + 0.1],
        ],
        closed: false,
      },
    ]),
  };
}

/* ───────────── site : socle de maquette, allée, arbres, jardinières, silhouettes ───────────── */
export function buildSite(low: boolean): PlaceGeo {
  const solid = new Drawing();
  const lines: Seg[] = [];

  // socle : plateau rond, bord à l'encre
  solid.solid(cyl(BASE_R, BASE_R + 0.06, 0.34, low ? 72 : 128, [0, BASE_TOP - 0.17, 0]), { color: "#e7e0cd", strength: 0.1, threshold: 30 });
  const yl = BASE_TOP + 0.006;
  const ring = circlePoints(BASE_R - 0.7, yl, 128);
  for (let i = 0; i < ring.length; i++) lines.push(ring[i], ring[(i + 1) % ring.length]);

  // allée d'accès : deux bordures qui s'évasent + joints de dallage
  const z1 = PORCH_Z + 3.7;
  const w0 = 2.5;
  const w1 = 3.5;
  const edgeZ = (x: number) => Math.sqrt(Math.max(BASE_R * BASE_R - x * x, 0)) - 0.5;
  for (const sx of [-1, 1]) lines.push(V3(sx * w0, yl, z1), V3(sx * w1, yl, edgeZ(sx * w1)));
  lines.push(V3(-w0, yl, z1), V3(w0, yl, z1));
  for (let z = z1 + 0.9; z < edgeZ(w1) - 0.2; z += 0.9) {
    const w = w0 + ((z - z1) / (edgeZ(w1) - z1)) * (w1 - w0);
    lines.push(V3(-w, yl, z), V3(w, yl, z));
  }

  // jardinières verdigris et leur acacia, de part et d'autre de la porte
  for (const p of PLANTERS) {
    solid.solid(box(p.w, 0.55, p.d, [p.x, BASE_TOP + 0.275, p.z]), { color: "#8fb9a6", strength: 0.18 });
    acacia(solid, p.x, BASE_TOP + 0.55, p.z, 1.1, low);
  }
  // arbres de la maquette
  for (const t of TREES) tree(solid, t.x, BASE_TOP, t.z, t.r, t.h, low);

  // silhouettes de visiteurs : échelle humaine, à l'encre
  for (const f of FIGURES) {
    const body = cyl(0.17 * f.s, 0.23 * f.s, 1.1 * f.s, 10, [f.x, BASE_TOP + SLAB + 0.55 * f.s, f.z]);
    const head = new THREE.SphereGeometry(0.15 * f.s, 12, 8).translate(f.x, BASE_TOP + SLAB + 1.28 * f.s, f.z);
    solid.solid(body, { color: FIGURE, threshold: false, strength: 0.3, smooth: true });
    solid.solid(head, { color: FIGURE, threshold: false, strength: 0.3, smooth: true });
  }

  const so = finish(solid);
  return {
    faces: null,
    edges: null,
    floor: null,
    floorLines: null,
    brass: null,
    indigo: null,
    solid: so.faces,
    solidEdges: mergeLines([so.lines, linesOf(lines)]),
    solidBrass: null,
    ring: null,
  };
}

const LEAF = "#cddbc0";
const FIGURE = "#4a4c66";

function tree(d: Drawing, x: number, y: number, z: number, r: number, h: number, low: boolean) {
  d.solid(box(0.16, h, 0.16, [x, y + h / 2, z]), { color: "#d9d2bd", strength: 0.1 });
  const g = new THREE.IcosahedronGeometry(r, low ? 0 : 1);
  g.scale(1, 0.82, 1);
  g.translate(x, y + h + r * 0.55, z);
  d.solid(g, { color: LEAF, strength: 0.34, threshold: false });
}

/** Acacia en parasol (houppier aplati), comme l'arbre de la cour. */
function acacia(d: Drawing, x: number, y: number, z: number, r: number, low: boolean) {
  const h = 1.8;
  d.solid(box(0.15, h, 0.15, [x, y + h / 2, z]), { color: "#d9d2bd", strength: 0.1 });
  const g = new THREE.IcosahedronGeometry(r * 1.35, low ? 0 : 1);
  g.scale(1, 0.46, 1);
  g.translate(x, y + h + 0.25, z);
  d.solid(g, { color: LEAF, strength: 0.34, threshold: false });
}
