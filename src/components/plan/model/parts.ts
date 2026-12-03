/**
 * Géométries de la maquette au trait, lieu par lieu (hall, trois ailes, porche, site).
 * Toutes les formes sont construites en coordonnées locales d'aile (u le long de l'axe, v latéral) puis posées par rotation.
 * Retour : faces (coque translucide), arêtes encre, dalle opaque, détails en lignes (laiton / indigo), éléments opaques colorés.
 */
import * as THREE from "three";
import { MAQUETTE } from "@/components/three/museumLayout";
import type { SalleSlug } from "@/data/collection";
import { LANDMARKS, keyVitrineGlass, keyVitrineSolid, type Seg } from "../objects";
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
  PLANTERS,
  PORCH_H,
  PORCH_HALF,
  PORCH_Z,
  PORTAL_HALF,
  PORTAL_SPRING,
  PORTALS,
  SLAB,
  T,
  TREES,
  WINDOW_U,
  WING_H,
  WING_HALF,
  WING_U_OUT,
  WING_V_OUT,
  hallWallPolygons,
  wingLink,
  wingLoop,
  wingWallU,
} from "../layout";
import { Drawing, box, circlePoints, cyl, prism, quad, tris, INK } from "./kit";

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
  const n = 4;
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
  const ribs = 6;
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

/* ───────────── aile ───────────── */
export function buildWing(slug: SalleSlug, low: boolean): PlaceGeo {
  const shell = new Drawing();
  const floorD = new Drawing();
  const solid = new Drawing();
  const brass: Seg[] = [];
  const indigo: Seg[] = [];
  const solidBrass: Seg[] = [];

  shell.solid(prism(wingWallU(), SLAB, WING_H), { threshold: 30 });
  if (slug === "energie") sawtooth(shell, brass, indigo);
  if (slug === "sante") vault(shell, brass, low ? 12 : 22);
  if (slug === "communication") gable(shell, brass);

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

  LANDMARKS[slug]({ solid, brass: solidBrass });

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
  const dome = new THREE.SphereGeometry(Rs, low ? 28 : 56, low ? 8 : 14, 0, Math.PI * 2, 0, phiMax);
  dome.translate(0, HALL_H + DOME_RISE - Rs, 0);
  shell.solid(dome, { threshold: 30, smooth: true, twoSided: true });
  const yOff = HALL_H + DOME_RISE - Rs;
  const meridians = low ? 8 : 16;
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
    const pts = circlePoints(Rs * 1.002 * Math.sin(phiMax * k), Rs * 1.002 * Math.cos(phiMax * k) + yOff, low ? 32 : 64);
    for (let i = 0; i < pts.length; i++) brass.push(pts[i], pts[(i + 1) % pts.length]);
  }

  // vitrine « Pièce n° 1 » : cloche de verre avec la coque, piédestal et clé opaques
  shell.solid(keyVitrineGlass(), { threshold: 30, strength: 0.1 });
  keyVitrineSolid(solid, solidBrass);

  // dallage + incrustations
  floorD.solid(cyl(HALL_OUT, HALL_OUT, SLAB - BASE_TOP, low ? 40 : 72, [0, (SLAB + BASE_TOP) / 2, 0]), { threshold: false, color: IVORY_FLOOR, strength: 0.06 });
  const ring = (r: number) => {
    const pts = circlePoints(r, SLAB + 0.004, 72);
    for (let i = 0; i < pts.length; i++) brass.push(pts[i], pts[(i + 1) % pts.length]);
  };
  ring(HALL_IN - 0.35);
  ring(3.5);
  ring(1.9);
  floorD.polyline(circlePoints(HALL_OUT - 0.02, SLAB + 0.004, 72), true);

  const s = finish(shell);
  const f = finish(floorD);
  const so = finish(solid);
  // traits laiton = lignes de détail + contour des huisseries
  const brassGeo = mergeLines([linesOf(brass), portalLines.lineGeometry()]);
  return { faces: s.faces, edges: s.lines, floor: f.faces, floorLines: f.lines, brass: brassGeo, indigo: null, solid: so.faces, solidEdges: so.lines, solidBrass: linesOf(solidBrass) };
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
  const indigo: Seg[] = [];
  const z0 = 4.6;
  const zFace = PORCH_Z + 0.25;
  const wallX = PORCH_HALF + T;

  for (const sgn of [-1, 1]) {
    const x0 = sgn * PORCH_HALF;
    const x1 = sgn * wallX;
    shell.solid(
      prism(
        [
          [Math.min(x0, x1), z0],
          [Math.max(x0, x1), z0],
          [Math.max(x0, x1), zFace],
          [Math.min(x0, x1), zFace],
        ],
        SLAB,
        PORCH_H,
      ),
      { threshold: 30 },
    );
  }
  // toit plat du sas
  shell.solid(
    prism(
      [
        [-wallX, 5.2],
        [wallX, 5.2],
        [wallX, zFace],
        [-wallX, zFace],
      ],
      PORCH_H,
      PORCH_H + 0.14,
    ),
    { threshold: 30 },
  );
  // façade percée d'un arc (huisserie laiton)
  const front = portalBlock(wallX, PORCH_H + 0.14, ENTRY_HALF, 1.45, 0.5);
  front.translate(PORCH_Z, SLAB, 0);
  front.rotateY(-Math.PI / 2);
  shell.solid(front, { color: "#ead9a6", threshold: false, strength: 0.18 });
  const frontLines = new Drawing().edges(front, 30).lineGeometry();

  // porte verte patinée : deux vantaux, imposte, poignées en laiton, seuil
  const PG = MAQUETTE.porte;
  const zD = PORCH_Z - 0.1;
  for (const sgn of [-1, 1]) {
    solid.solid(box(ENTRY_HALF - 0.04, 1.45, 0.08, [sgn * (ENTRY_HALF / 2 + 0.01), SLAB + 0.725, zD]), { color: PG, strength: 0.16 });
    // croisillons du vantail
    const cx = sgn * (ENTRY_HALF / 2 + 0.01);
    const zf = zD + 0.045;
    brass.push(V3(cx, SLAB + 0.05, zf), V3(cx, SLAB + 1.43, zf));
    for (const y of [0.5, 0.97]) brass.push(V3(cx - ENTRY_HALF / 2 + 0.04, SLAB + y, zf), V3(cx + ENTRY_HALF / 2 - 0.04, SLAB + y, zf));
    solid.solid(new THREE.SphereGeometry(0.06, 10, 8).translate(sgn * 0.14, SLAB + 0.95, zD + 0.1), { color: "#c79d48", threshold: false, strength: 0.3, smooth: true });
  }
  const trans = new THREE.Shape();
  trans.moveTo(-ENTRY_HALF + 0.04, 0);
  trans.absarc(0, 0, ENTRY_HALF - 0.04, Math.PI, 0, true);
  trans.closePath();
  const transGeo = new THREE.ShapeGeometry(trans, 20);
  transGeo.translate(0, SLAB + 1.45, zD);
  solid.solid(transGeo, { color: "#8fb9a6", strength: 0.1, twoSided: true });
  brass.push(V3(0, SLAB + 1.45, zD + 0.01), V3(0, SLAB + 1.45 + ENTRY_HALF - 0.04, zD + 0.01));
  solid.solid(box(ENTRY_HALF * 2 + 0.5, 0.05, 0.7, [0, SLAB + 0.025, PORCH_Z + 0.28]), { color: "#e4dcc6", strength: 0.1 });

  // auvent de panneaux sur poteaux d'acier (comme dans la cour de la photographie)
  const { half, zBack, zFront, yBack, yFront } = CANOPY;
  const rows = 2;
  const cols = 2;
  const pw = (half * 2) / cols;
  const pd = (zFront - zBack) / rows;
  const tilt = Math.atan2(yBack - yFront, zFront - zBack);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -half + pw * (c + 0.5);
      const cz = zBack + pd * (r + 0.5);
      const cy = yBack + ((yFront - yBack) * (r + 0.5)) / rows;
      const g = new THREE.BoxGeometry(pw - 0.08, 0.07, pd - 0.08);
      g.rotateX(tilt);
      g.translate(cx, cy, cz);
      solid.solid(g, { color: MAQUETTE.panneau, strength: 0.32 });
      // cellules
      const hx = (pw - 0.08) / 2;
      const hz = (pd - 0.08) / 2;
      const yAt = (zz: number) => cy + Math.tan(-tilt) * 0 + (zz - cz) * Math.tan(tilt) + 0.04;
      for (let k = 1; k < 4; k++) {
        const x = cx - hx + (k * 2 * hx) / 4;
        indigo.push(V3(x, yAt(cz - hz), cz - hz), V3(x, yAt(cz + hz), cz + hz));
      }
      const x0 = cx - hx;
      const x1 = cx + hx;
      indigo.push(V3(x0, yAt(cz), cz), V3(x1, yAt(cz), cz));
    }
  }
  const postY = (yBack + yFront) / 2 - 0.05;
  for (const sx of [-1, 1]) {
    for (const [pz, yTop] of [
      [zBack + 0.15, yBack - 0.07],
      [zFront - 0.15, yFront - 0.07],
    ] as const) {
      solid.solid(box(0.1, yTop - SLAB, 0.1, [sx * (half - 0.15), SLAB + (yTop - SLAB) / 2, pz]), { color: "#e4dcc6", strength: 0.12 });
    }
    solid.solid(box(0.08, 0.1, zFront - zBack, [sx * (half - 0.15), postY - 0.0, (zFront + zBack) / 2], [tilt, 0, 0]), { color: "#e4dcc6", strength: 0.1, threshold: 30 });
  }
  void low;

  const s = finish(shell);
  const so = finish(solid);
  return {
    faces: s.faces,
    edges: s.lines,
    floor: null,
    floorLines: null,
    brass: mergeLines([new Drawing().segments(brass).lineGeometry(), frontLines]),
    indigo: new Drawing().segments(indigo).lineGeometry(),
    solid: so.faces,
    solidEdges: so.lines,
  };
}

/* ───────────── site : socle de maquette, allée, arbres, jardinières, silhouettes ───────────── */
export function buildSite(low: boolean): PlaceGeo & { figures: THREE.BufferGeometry; figureEdges: null } {
  const solid = new Drawing();
  const lines: Seg[] = [];

  // socle : plateau rond, bord en encre
  solid.solid(cyl(BASE_R, BASE_R + 0.06, 0.34, low ? 64 : 112, [0, BASE_TOP - 0.17, 0]), { color: "#e7e0cd", strength: 0.1, threshold: 30 });
  const yl = BASE_TOP + 0.006;
  for (const r of [BASE_R - 0.7]) {
    const pts = circlePoints(r, yl, 96);
    for (let i = 0; i < pts.length; i++) lines.push(pts[i], pts[(i + 1) % pts.length]);
  }
  // allée d'accès : deux bordures + joints de dallage
  const z1 = PORCH_Z + 0.9;
  const z2 = BASE_R - 0.4;
  for (const sx of [-2.3, 2.3]) lines.push(V3(sx, yl, z1 + 2.8), V3(sx * 1.35, yl, Math.sqrt(Math.max(BASE_R * BASE_R - (sx * 1.35) ** 2, 0)) - 0.4));
  for (let z = z1 + 3.4; z < z2 - 0.4; z += 0.9) {
    const w = 2.3 + ((z - (z1 + 2.8)) / (z2 - z1 - 2.8)) * 0.8;
    lines.push(V3(-w, yl, z), V3(w, yl, z));
  }
  // parvis
  lines.push(V3(-2.3, yl, z1 + 2.8), V3(2.3, yl, z1 + 2.8));

  // jardinières verdigris et leur acacia
  for (const p of PLANTERS) {
    solid.solid(box(p.w, 0.55, p.d, [p.x, BASE_TOP + 0.275, p.z]), { color: "#8fb9a6", strength: 0.18 });
    acacia(solid, p.x, BASE_TOP + 0.55, p.z, 1.1, low);
  }

  // arbres de la maquette
  for (const t of TREES) tree(solid, t.x, BASE_TOP, t.z, t.r, t.h, low);

  // silhouettes de visiteurs : échelle humaine
  const figs = new Drawing();
  for (const f of FIGURES) {
    const body = cyl(0.2 * f.s, 0.24 * f.s, 1.1 * f.s, 10, [f.x, BASE_TOP + 0.55 * f.s + 0.02, f.z]);
    const head = new THREE.SphereGeometry(0.17 * f.s, 12, 8).translate(f.x, BASE_TOP + 1.3 * f.s + 0.02, f.z);
    figs.solid(body, { color: INK, threshold: false, strength: 0.1, smooth: true });
    figs.solid(head, { color: INK, threshold: false, strength: 0.1, smooth: true });
  }

  const so = finish(solid);
  const fg = finish(figs);
  return {
    faces: null,
    edges: null,
    floor: null,
    floorLines: null,
    brass: null,
    indigo: null,
    solid: so.faces,
    solidEdges: mergeLines([so.lines, new Drawing().segments(lines).lineGeometry()]),
    figures: fg.faces as THREE.BufferGeometry,
    figureEdges: null,
  };
}

const LEAF = "#d8e2cf";

function tree(d: Drawing, x: number, y: number, z: number, r: number, h: number, low: boolean) {
  d.solid(box(0.16, h, 0.16, [x, y + h / 2, z]), { color: "#d9d2bd", strength: 0.1 });
  const g = new THREE.IcosahedronGeometry(r, low ? 0 : 1);
  g.scale(1, 0.82, 1);
  g.translate(x, y + h + r * 0.55, z);
  d.solid(g, { color: LEAF, strength: 0.28, threshold: 28 });
}

/** Acacia en parasol (houppier aplati), comme l'arbre de la cour. */
function acacia(d: Drawing, x: number, y: number, z: number, r: number, low: boolean) {
  const h = 1.8;
  d.solid(box(0.15, h, 0.15, [x, y + h / 2, z]), { color: "#d9d2bd", strength: 0.1 });
  const g = new THREE.IcosahedronGeometry(r * 1.35, low ? 0 : 1);
  g.scale(1, 0.46, 1);
  g.translate(x, y + h + 0.25, z);
  d.solid(g, { color: LEAF, strength: 0.28, threshold: 28 });
}

export { DOOR_HALF };
