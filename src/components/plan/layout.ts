/**
 * Géométrie de la maquette du musée — source unique pour la 3D (MuseumBuilding) ET le plan SVG de repli.
 * Les dimensions viennent de `three/museumLayout.ts` (source unique de toutes les scènes).
 * Repère : x vers la droite, z vers le visiteur (façade / entrée en bas), y vers le haut. 1 unité = 1 m.
 * Chaque aile se décrit en coordonnées locales (u vers l'extérieur depuis le centre du hall, v latéral) ;
 * on la place dans le monde par une rotation d'axe Y de −θ (voir `toWorld`).
 */
import { ANGLE_AILE, DIM } from "@/components/three/museumLayout";
import { SALLES, type SalleSlug } from "@/data/collection";

export type Pt = readonly [number, number];

/* ───────────── constantes d'architecture ───────────── */
export const T = 0.4; // épaisseur des murs
export const HALL_OUT = DIM.hallR; // rayon extérieur du hall
export const HALL_IN = HALL_OUT - T; // rayon intérieur
export const HALL_H = DIM.hallH;
export const DOME_RISE = 2.3; // flèche de la coupole
export const WING_H = DIM.wingH;
export const WING_HALF = (DIM.wingW - 2 * T) / 2; // demi-largeur intérieure (2,8)
export const WING_V_OUT = WING_HALF + T; // demi-largeur extérieure (3,2)
export const WING_END = HALL_OUT + DIM.wingL; // fond de l'aile, face intérieure (14,2)
export const WING_U_OUT = WING_END + T; // fond de l'aile, face extérieure
export const LANDMARK_U = DIM.landmarkX;
export const SLAB = 0.06; // hauteur du dallage au-dessus du socle
export const BASE_R = DIM.baseR; // rayon du socle de la maquette
export const BASE_TOP = 0.02; // dessus du socle

/** Passages du hall : demi-largeur libre, huisserie (cadre laiton) et naissance de l'arc. */
export const DOOR_HALF = 1.6;
export const ENTRY_HALF = 1.5;
export const PORTAL_HALF = 2.0;
export const PORTAL_SPRING = 2.1;

/** Porche d'entrée. */
export const PORCH_HALF = DIM.porchW / 2 - T; // demi-largeur intérieure (2,1)
export const PORCH_Z = HALL_OUT + DIM.porchD; // façade du porche (10,8)
export const PORCH_H = DIM.porchH;
export const PORCH_WALL_X = PORCH_HALF + T; // demi-largeur extérieure du sas
/** Début des murs du sas : enfoncés dans l'épaisseur du mur courbe du hall, sans déborder à l'intérieur. */
export const PORCH_Z0 = Math.sqrt(HALL_IN * HALL_IN - PORCH_WALL_X * PORCH_WALL_X) + 0.17;
/** Début du toit du sas, noyé dans le mur du hall. */
export const PORCH_ROOF_Z0 = Math.sqrt(HALL_OUT * HALL_OUT - PORCH_WALL_X * PORCH_WALL_X) - 0.12;
export const CANOPY = { half: 2.4, zBack: PORCH_Z + 0.85, zFront: PORCH_Z + 3.05, yBack: 3.05, yFront: 2.8 };

/** Le cadran 2006 → 2046 au centre du hall : socle, plateau annulaire (rayons extérieur et intérieur), rayon et longueur des encoches (m). */
export const CADRAN = { plinthR: 2.8, plinthH: 0.5, outer: 2.5, inner: 1.5, plateH: 0.14, notchR: 2.0, notchLen: 0.7 } as const;

/** Les ailes du plan, dans l'ordre des salles (SALLES) ; une salle sans angle dans `ANGLE_AILE` n'a pas d'aile dessinée. */
export const ORDRE: SalleSlug[] = SALLES.map((s) => s.slug).filter((slug) => slug in ANGLE_AILE);
export const ENTRY_ANGLE = Math.PI / 2;

/** Passage local (u, v) → monde (x, z) pour une aile d'angle θ. */
export function toWorld(theta: number, u: number, v: number): Pt {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [u * c - v * s, u * s + v * c];
}
export const wingAngle = (slug: SalleSlug) => ANGLE_AILE[slug];

/* ───────────── contours d'une aile (coordonnées locales) ───────────── */
const arcPts = (r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [r * Math.cos(a), r * Math.sin(a)] as Pt;
  });

/** Chemin « lointain » (côtés + fond) décalé de d ; les points proches suivent un cercle de rayon rNear. */
export function wingFar(d: number, rNear: number): Pt[] {
  const hw = WING_HALF + d;
  const u1 = WING_END + d;
  const near = (v: number) => Math.sqrt(Math.max(rNear * rNear - v * v, 0));
  return [
    [near(hw), -hw],
    [u1, -hw],
    [u1, hw],
    [near(hw), hw],
  ];
}

/** Boucle fermée (sol, contour) d'une aile, décalée de d, refermée le long du mur extérieur du hall. */
export function wingLoop(d = 0, arcSteps = 14): Pt[] {
  const far = wingFar(d, HALL_OUT);
  const hw = WING_HALF + d;
  const pts: Pt[] = [...far];
  for (let i = 1; i < arcSteps; i++) {
    const v = hw - (2 * hw * i) / arcSteps;
    pts.push([Math.sqrt(Math.max(HALL_OUT * HALL_OUT - v * v, 0)), v]);
  }
  return pts;
}

/** Polygone en U des murs d'une aile (ouvert côté hall, extrémités noyées dans le mur du hall). */
export function wingWallU(): Pt[] {
  return [...wingFar(T, HALL_OUT), ...wingFar(0, HALL_IN).reverse()];
}

/** Croissant de toiture plate qui relie le hall au premier élément de toit d'une aile. */
export function wingLink(u0: number, vHalf: number, n = 10): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const v = -vHalf + (2 * vHalf * i) / n;
    pts.push([Math.sqrt(Math.max(HALL_OUT * HALL_OUT - v * v, 0)), v]);
  }
  pts.push([u0, vHalf], [u0, -vHalf]);
  return pts;
}

/* ───────────── mur annulaire du hall et passages ───────────── */
export interface Portal {
  angle: number;
  /** Demi-largeur libre de l'ouverture. */
  inner: number;
  kind: "wing" | "entry";
  slug?: SalleSlug;
}
export const PORTALS: Portal[] = [
  ...ORDRE.map((slug) => ({ angle: ANGLE_AILE[slug], inner: DOOR_HALF, kind: "wing" as const, slug })),
  { angle: ENTRY_ANGLE, inner: ENTRY_HALF, kind: "entry" as const },
];

/**
 * Segments du mur du hall entre les passages, en polygones (x, z) ; les extrémités sont coupées PARALLÈLEMENT à l'axe
 * du passage (à `PORTAL_HALF − 0,05`) pour s'ajuster exactement à l'huisserie.
 */
export function hallWallPolygons(arcSteps = 28): Pt[][] {
  const TAU = Math.PI * 2;
  const norm = (a: number) => ((a % TAU) + TAU) % TAU;
  const s = PORTAL_HALF - 0.05;
  const ops = PORTALS.map((p) => ({ ...p, a: norm(p.angle) })).sort((p, q) => p.a - q.a);
  const polys: Pt[][] = [];
  for (let i = 0; i < ops.length; i++) {
    const cur = ops[i];
    const nxt = ops[(i + 1) % ops.length];
    const dOut = Math.asin(s / HALL_OUT);
    const dIn = Math.asin(s / HALL_IN);
    const o0 = cur.a + dOut;
    const i0 = cur.a + dIn;
    let o1 = nxt.a - dOut;
    let i1 = nxt.a - dIn;
    if (o1 <= o0) {
      o1 += TAU;
      i1 += TAU;
    }
    const n = Math.max(6, Math.round((arcSteps * (o1 - o0)) / (Math.PI / 2)));
    polys.push([...arcPts(HALL_OUT, o0, o1, n), ...arcPts(HALL_IN, i1, i0, n)]);
  }
  return polys;
}

/* ───────────── végétation et mobilier d'ambiance (déterministes) ───────────── */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TreeSpec {
  x: number;
  z: number;
  /** rayon de la couronne (m) */
  r: number;
  /** hauteur du tronc (m) */
  h: number;
}

const deg = (d: number) => (d * Math.PI) / 180;
const polar = (r: number, a: number): Pt => [r * Math.cos(a), r * Math.sin(a)];

/** Angles (rad, croissants dans [0, 2π[) des axes des creux entre deux ailes voisines. */
export const CREUX: number[] = (() => {
  const TAU = Math.PI * 2;
  const a = ORDRE.map((slug) => ((ANGLE_AILE[slug] % TAU) + TAU) % TAU).sort((p, q) => p - q);
  if (a.length < 2) return [];
  return a.map((v, i) => {
    const w = i + 1 < a.length ? a[i + 1] : a[0] + TAU;
    return (((v + w) / 2) % TAU + TAU) % TAU;
  });
})();

/** Distance angulaire signée minimale entre deux angles (rad, dans [0, π]). */
const dAng = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Arbres de la maquette : lignes d'arbres dans les creux entre les ailes, deux de part et d'autre de l'allée, couronne de lisière. */
export const TREES: TreeSpec[] = (() => {
  const rand = rng(2046);
  const out: TreeSpec[] = [];
  // positions arrondies au millimètre : le rendu serveur (SVG du repli) et le rendu client doivent s'accorder au dernier chiffre
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  const add = (r: number, a: number, size: number) => {
    const [x, z] = polar(r, a);
    out.push({ x: r3(x), z: r3(z), r: r3(size), h: r3(0.8 + size * 0.6) });
  };
  // creux entre les ailes (le creux de l'entrée reste libre : porche, jardinières, allée)
  for (const g of CREUX) {
    if (dAng(g, ENTRY_ANGLE) < deg(20)) continue;
    add(10.9, g, 0.86);
    add(13.4, g, 0.76);
  }
  // de part et d'autre de l'allée d'accès
  for (const sx of [-1, 1]) out.push({ x: sx * 6.4, z: r3(PORCH_Z + 3.4), r: 0.64, h: 1.18 });
  // lisière : pas d'arbre dans l'axe d'une aile ni sur l'allée d'accès
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = deg(-90 + (360 * i) / N + (rand() - 0.5) * 7);
    const wob = (rand() - 0.5) * 0.7;
    const r = 0.62 + rand() * 0.34;
    if (dAng(a, ENTRY_ANGLE) < deg(17)) continue;
    if (ORDRE.some((slug) => dAng(a, ANGLE_AILE[slug]) < deg(15))) continue;
    add(16.0 + wob, a, r);
  }
  return out;
})();

/** Jardinières verdigris de part et d'autre de la porte, avec leur acacia, comme dans la cour de la photographie. */
export const PLANTERS = [
  { x: -3.7, z: PORCH_Z + 0.35, w: 1.5, d: 0.7 },
  { x: 3.7, z: PORCH_Z + 0.35, w: 1.5, d: 0.7 },
] as const;

/** Silhouettes de visiteurs (échelle humaine) : monde (x, z) et taille relative. */
export interface FigureSpec {
  x: number;
  z: number;
  s: number;
}
/** Visiteurs d'une aile : (u le long de l'axe, v latéral, taille). Repli pour une salle sans liste. */
const WING_FIGS: Partial<Record<SalleSlug, [number, number, number][]>> = {
  numerique: [
    [9.3, -2.0, 1],
    [13.1, 1.8, 0.95],
  ],
  espace: [
    [9.4, 2.0, 1.05],
    [13.0, -1.9, 0.9],
  ],
  sante: [
    [13.2, 1.9, 1],
    [9.3, -1.8, 1.08],
  ],
  energie: [
    [9.2, 1.9, 0.95],
    [13.1, -1.8, 1],
  ],
};
const WING_FIGS_DEFAULT: [number, number, number][] = [
  [9.3, -1.9, 1],
  [13.1, 1.8, 1],
];
export const FIGURES: FigureSpec[] = (() => {
  const f: FigureSpec[] = [
    // hall, autour du cadran
    { x: -4.3, z: 3.1, s: 1 },
    { x: 4.4, z: -2.6, s: 0.95 },
    { x: 3.4, z: 4.9, s: 1.05 },
    { x: -3.0, z: -4.6, s: 1 },
    // porche et parvis
    { x: -0.8, z: PORCH_Z + 0.6, s: 1 },
    { x: 0.7, z: PORCH_Z + 1.9, s: 1.08 },
    { x: -1.3, z: PORCH_Z + 5.0, s: 0.95 },
    { x: 1.6, z: PORCH_Z + 6.4, s: 1 },
  ];
  for (const slug of ORDRE) {
    for (const [u, v, s] of WING_FIGS[slug] ?? WING_FIGS_DEFAULT) {
      const [x, z] = toWorld(ANGLE_AILE[slug], u, v);
      f.push({ x, z, s });
    }
  }
  return f;
})();

/** Fenêtres à croisillons des murs latéraux : positions u le long de l'aile. */
export const WINDOW_U = [9.8, 11.4, 13.0];
/** Fenêtre du fond de l'aile : positions v. */
export const END_WINDOW_V = [-1.4, 1.4];
