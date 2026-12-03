"use client";

/**
 * Base lunaire (2046) — RÉUSSITE IMAGINÉE : maquette d'architecte d'un futur possible, au bord d'un cratère du
 * pôle Sud de la Lune. Trois modules habités (deux demi-cylindres couchés, une tour à dôme) reliés par des couloirs
 * et un nœud, hublots qui luisent faiblement, un sas-hangar, trois mâts solaires verticaux sur la crête, une antenne
 * tournée vers la Terre, un rover et ses traces. Le fond du cratère reste dans l'ombre permanente (un soupçon de
 * givre ; une lentille de glace se devine dans la tranche du socle). La Terre (indigo et blanc) est montée sur une
 * tige fine, comme dans une maquette de musée.
 * Origine = centre de la base du socle ; +Y vers le haut ; 1 unité = 1 m (taille de maquette, Ø 1 m).
 * `explode` (0 → 1) : la Terre monte sur sa tige télescopique et tourne.
 */
import type { ExhibitProps } from "../types";
import * as THREE from "three";
import { Assembly, AssemblyView, type Built, clamp01, inkMaterial, makeNoise, matte, mul, once, smoothstep, T, TEINTES, type V3 } from "./heros-b/kit";
import { addDisc, aimY, dishGeometry, halfCylinderGeometry, portholeAt, strut } from "./heros-b/shapes";
import { bakeGround, craterHeight, type Crater, earthTexture, hexRgb, mixRgb, type RGB, scatterCraters, solarTexture, strataTexture } from "./heros-b/textures";

type Key = "sol" | "tranche" | "dessous" | "ivoire" | "socle" | "alu" | "anthracite" | "laiton" | "solaire" | "hublot" | "roche" | "terre";

/* ───────────── Implantation (mètres, repère du socle ; +Z = avant) ───────────── */

export const BASE_R = 0.5;
const R = BASE_R;
const G0 = 0.07;
/** Grand cratère d'ombre permanente (centre hors du disque, à l'arrière gauche). */
const CRATER = { x: -0.47, z: -0.45, r: 0.45, d: 0.06 };
const SMALL: Crater[] = [
  { x: -0.12, z: 0.42, r: 0.045, d: 0.009 },
  { x: 0.4, z: -0.2, r: 0.035, d: 0.007 },
];
const SLAB = 0.008;
const CORR_R = 0.02;

const dirOf = (yaw: number): [number, number] => [Math.cos(yaw), -Math.sin(yaw)];
const HAB_A = { x: 0.04, z: 0.06, yaw: 0.25, L: 0.3, r: 0.072 };
const [ax, az] = dirOf(HAB_A.yaw);
const A_RIGHT: [number, number] = [HAB_A.x + ax * (HAB_A.L / 2), HAB_A.z + az * (HAB_A.L / 2)];
const A_LEFT: [number, number] = [HAB_A.x - ax * (HAB_A.L / 2), HAB_A.z - az * (HAB_A.L / 2)];
const HAB_B = { x: A_RIGHT[0] + ax * 0.13, z: A_RIGHT[1] + az * 0.13, r: 0.07, h: 0.07 };
const NODE = { x: A_LEFT[0] - ax * 0.065, z: A_LEFT[1] - az * 0.065, r: 0.03 };
const LAB_C = (() => {
  const yaw = 0.95;
  const [cx, cz] = dirOf(yaw);
  const L = 0.17;
  return { yaw, L, r: 0.058, x: NODE.x - cx * (0.065 + L / 2), z: NODE.z - cz * (0.065 + L / 2), dx: cx, dz: cz };
})();
const HANGAR = (() => {
  const x = 0.29;
  const z = 0.22;
  const ux = x - HAB_B.x;
  const uz = z - HAB_B.z;
  const n = Math.hypot(ux, uz);
  return { x, z, w: 0.09, d: 0.085, h: 0.05, yaw: Math.atan2(ux / n, uz / n), ux: ux / n, uz: uz / n };
})();
const ROVER = { x: 0.13, z: 0.35, yaw: Math.PI - 0.25 };
const ANTENNA = { x: 0.13, z: -0.24 };
const EARTH = { x: 0.26, z: -0.36, y: 0.6, r: 0.048 };
const MASTS: [number, number][] = [28, 48, 68].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return [CRATER.x + (CRATER.r - 0.004) * Math.cos(a), CRATER.z + (CRATER.r - 0.004) * Math.sin(a)];
});
/** Orientation commune des panneaux (normale vers l'avant droit, face au soleil rasant). */
const PANEL_YAW = Math.atan2(0.6, 0.8);

/** Emprises à garder planes (x, z, rayon). */
const PADS: [number, number, number][] = [
  [HAB_A.x, HAB_A.z, 0.2],
  [HAB_B.x, HAB_B.z, 0.11],
  [NODE.x, NODE.z, 0.06],
  [LAB_C.x, LAB_C.z, 0.13],
  [HANGAR.x, HANGAR.z, 0.09],
  [ROVER.x, ROVER.z, 0.07],
  [ANTENNA.x, ANTENNA.z, 0.05],
  [EARTH.x, EARTH.z, 0.03],
];

/* ───────────── Sol ───────────── */

const noise = makeNoise(77, 64);
const craterT = (x: number, z: number) => Math.hypot(x - CRATER.x, z - CRATER.z) / CRATER.r;

function padMask(x: number, z: number): number {
  let m = 0;
  for (const [px, pz, pr] of PADS) m = Math.max(m, smoothstep(pr + 0.05, pr, Math.hypot(x - px, z - pz)));
  for (const [mx, mz] of MASTS) m = Math.max(m, smoothstep(0.08, 0.04, Math.hypot(x - mx, z - mz)));
  return m;
}

function groundHeight(x: number, z: number): number {
  const t = craterT(x, z);
  const bowl = t < 1 ? -CRATER.d * (1 - smoothstep(0.35, 1, t)) : 0;
  const rim = 0.016 * Math.exp(-(((t - 1) / 0.12) ** 2));
  let h = G0 + bowl + rim + (noise.fbm(x * 6 + 1.3, z * 6 + 4.2, 3) - 0.5) * 0.012 * (1 - padMask(x, z)) * smoothstep(0.8, 1.15, t);
  for (const c of SMALL) h += craterHeight(c, x, z);
  return h;
}

const grain = (x: number, z: number) => {
  const s = Math.sin(x * 1257.3 + z * 7589.1) * 43758.5453;
  return s - Math.floor(s);
};

function bakeBaseGround() {
  const micro = scatterCraters(9, 60, R, 0.005, 0.026, (x, z, r) => padMask(x, z) > 0.01 || craterT(x, z) < 1.15 || SMALL.some((c) => Math.hypot(x - c.x, z - c.z) < c.r * 1.7 + r));
  const all = [...SMALL, ...micro];
  const BASE = hexRgb("#bfbbb2");
  const DARK = hexRgb("#9d998f");
  const LIGHT = hexRgb("#d8d4ca");
  const SHADOW = hexRgb("#393941");
  const FROST = hexRgb("#cfdbe6");
  return bakeGround({
    R,
    size: 768,
    nsize: 512,
    color: (x, z): RGB => {
      const n = noise.fbm(x * 9 + 11, z * 9 + 5, 4);
      let c = mixRgb(DARK, BASE, smoothstep(0.25, 0.6, n));
      c = mixRgb(c, LIGHT, smoothstep(0.62, 0.85, n) * 0.5);
      c = mixRgb(c, LIGHT, padMask(x, z) * 0.35);
      const t = craterT(x, z);
      c = mixRgb(c, LIGHT, Math.exp(-(((t - 1.03) / 0.07) ** 2)) * 0.45);
      const dark = smoothstep(1.0, 0.86, t);
      c = mixRgb(c, SHADOW, dark * 0.9);
      if (dark > 0.4 && grain(x * 1.7, z * 1.3) > 0.982) c = mixRgb(c, FROST, 0.6 * dark);
      for (const cr of all) {
        const u = Math.hypot(x - cr.x, z - cr.z) / cr.r;
        if (u > 1.7) continue;
        c = mixRgb(c, DARK, smoothstep(0.95, 0.3, u) * 0.5);
        c = mixRgb(c, LIGHT, Math.exp(-(((u - 1.08) / 0.2) ** 2)) * 0.5);
      }
      const g = (grain(x, z) - 0.5) * 16;
      return [c[0] + g, c[1] + g, c[2] + g];
    },
    detail: (x, z) => {
      let h = (noise.fbm(x * 70 + 3, z * 70 + 8, 3) - 0.5) * 0.0012;
      for (const cr of micro) if (Math.abs(x - cr.x) < cr.r * 2.2 && Math.abs(z - cr.z) < cr.r * 2.2) h += craterHeight(cr, x, z);
      return h;
    },
    decorate: (ctx, px, k) => {
      // traces du rover : du sas jusqu'à l'arrière du rover
      const door: [number, number] = [HANGAR.x + HANGAR.ux * 0.07, HANGAR.z + HANGAR.uz * 0.07];
      const back: [number, number] = [ROVER.x + Math.cos(ROVER.yaw) * 0.045, ROVER.z - Math.sin(ROVER.yaw) * 0.045];
      ctx.strokeStyle = "rgba(84,82,78,0.55)";
      ctx.lineWidth = Math.max(1.2, k * 0.004);
      ctx.setLineDash([k * 0.006, k * 0.003]);
      for (const off of [-0.026, 0.026]) {
        const [x0, y0] = px(door[0] + off, door[1]);
        const [x1, y1] = px(door[0] + off, door[1] + 0.08);
        const [x2, y2] = px(back[0] + 0.05, back[1] + off);
        const [x3, y3] = px(back[0], back[1] + off);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    },
    strength: 1,
  });
}

/* ───────────── Constructions ───────────── */

const at = (x: number, z: number, yaw = 0, y = G0) => T([x, y, z], [0, yaw, 0]);

/** Module couché : radier, coque demi-cylindrique, joints, hublots des deux côtés. */
function habHalf(A: Assembly<Key>, F: THREE.Matrix4, L: number, r: number, bands: number[], wins: number[], capWindow?: 1 | -1) {
  A.add("socle", new THREE.BoxGeometry(L + 0.024, SLAB, 2 * r + 0.024), { m: mul(F, T([0, SLAB / 2, 0])) });
  const H = mul(F, T([0, SLAB, 0]));
  A.add("ivoire", halfCylinderGeometry(L, r, 26), { m: H });
  for (const x of bands) A.add("alu", halfCylinderGeometry(0.007, r + 0.0025, 26), { m: mul(H, T([x, 0, 0])) });
  const phi = 0.95;
  for (const x of wins)
    for (const s of [1, -1]) portholeAt(A, "laiton", "hublot", H, [x, r * Math.cos(phi), s * r * Math.sin(phi)], [0, Math.cos(phi), s * Math.sin(phi)], 0.012);
  if (capWindow) portholeAt(A, "laiton", "hublot", H, [capWindow * (L / 2), r * 0.45, 0], [capWindow, 0, 0], 0.013);
}

function corridor(A: Assembly<Key>, a: [number, number], b: [number, number]) {
  const y = G0 + SLAB + CORR_R + 0.002;
  strut(A, "ivoire", [a[0], y, a[1]], [b[0], y, b[1]], CORR_R, 18, 30);
}

function buildStatic(): Built<Key> {
  const A = new Assembly<Key>(30);
  addDisc(A, { R, rings: 34, segs: 112, height: groundHeight }, { top: "sol", side: "tranche", bottom: "dessous" });

  // module A (habitat principal) et module C (laboratoire), reliés par un nœud
  habHalf(A, at(HAB_A.x, HAB_A.z, HAB_A.yaw), HAB_A.L, HAB_A.r, [-0.12, 0, 0.12], [-0.08, -0.04, 0.04, 0.08]);
  habHalf(A, at(LAB_C.x, LAB_C.z, LAB_C.yaw), LAB_C.L, LAB_C.r, [-0.06, 0.06], [-0.03, 0, 0.03], -1);
  A.add("socle", new THREE.CylinderGeometry(NODE.r + 0.012, NODE.r + 0.012, SLAB, 24), { p: [NODE.x, G0 + SLAB / 2, NODE.z] });
  A.add("ivoire", new THREE.CylinderGeometry(NODE.r, NODE.r, 0.06, 24), { p: [NODE.x, G0 + SLAB + 0.03, NODE.z] });
  A.add("alu", new THREE.CylinderGeometry(NODE.r + 0.003, NODE.r + 0.003, 0.006, 24), { p: [NODE.x, G0 + SLAB + 0.063, NODE.z] });
  corridor(A, A_LEFT, [NODE.x, NODE.z]);
  corridor(A, [NODE.x, NODE.z], [LAB_C.x + LAB_C.dx * (LAB_C.L / 2), LAB_C.z + LAB_C.dz * (LAB_C.L / 2)]);

  // module B : tour à dôme
  {
    const { x, z, r, h } = HAB_B;
    A.add("socle", new THREE.CylinderGeometry(r + 0.014, r + 0.014, SLAB, 32), { p: [x, G0 + SLAB / 2, z] });
    A.add("ivoire", new THREE.CylinderGeometry(r, r, h, 32, 1, true), { p: [x, G0 + SLAB + h / 2, z] });
    A.add("ivoire", new THREE.SphereGeometry(r, 28, 7, 0, Math.PI * 2, 0, Math.PI / 2), { p: [x, G0 + SLAB + h, z] });
    A.add("alu", new THREE.CylinderGeometry(r + 0.0025, r + 0.0025, 0.007, 32), { p: [x, G0 + SLAB + h - 0.0035, z] });
    A.add("anthracite", new THREE.CylinderGeometry(0.016, 0.019, 0.014, 20), { p: [x, G0 + SLAB + h + r - 0.003, z] });
    A.add("laiton", new THREE.CylinderGeometry(0.01, 0.01, 0.004, 16), { p: [x, G0 + SLAB + h + r + 0.006, z] });
    const F = at(x, z, 0, G0 + SLAB);
    for (let k = 0; k < 6; k++) {
      const azm = (k / 6) * Math.PI * 2 + 0.5;
      portholeAt(A, "laiton", "hublot", F, [r * Math.sin(azm), h * 0.52, r * Math.cos(azm)], [Math.sin(azm), 0, Math.cos(azm)], 0.012);
    }
  }
  corridor(A, A_RIGHT, [HAB_B.x - ax * HAB_B.r * 0.9, HAB_B.z - az * HAB_B.r * 0.9]);

  // sas-hangar (porte vers l'avant) relié à la tour
  {
    const { x, z, w, d, h, yaw } = HANGAR;
    const F = at(x, z, yaw);
    A.add("socle", new THREE.BoxGeometry(w + 0.02, SLAB, d + 0.02), { m: mul(F, T([0, SLAB / 2, 0])) });
    A.add("ivoire", new THREE.BoxGeometry(w, h, d), { m: mul(F, T([0, SLAB + h / 2, 0])) });
    A.add("ivoire", halfCylinderGeometry(d, w / 2, 20), { m: mul(F, T([0, SLAB + h, 0], [0, Math.PI / 2, 0])) });
    A.add("anthracite", new THREE.BoxGeometry(w * 0.66, h * 0.82, 0.004), { m: mul(F, T([0, SLAB + h * 0.41, d / 2 + 0.002])) });
    A.add("laiton", new THREE.BoxGeometry(w * 0.74, 0.005, 0.006), { m: mul(F, T([0, SLAB + h * 0.84, d / 2 + 0.003])) });
    portholeAt(A, "laiton", "hublot", F, [0, SLAB + h + w * 0.25, d / 2], [0, 0, 1], 0.011);
  }
  corridor(A, [HAB_B.x + HANGAR.ux * HAB_B.r * 0.9, HAB_B.z + HANGAR.uz * HAB_B.r * 0.9], [HANGAR.x - HANGAR.ux * (HANGAR.d / 2), HANGAR.z - HANGAR.uz * (HANGAR.d / 2)]);

  // trois mâts solaires verticaux sur la crête + câbles (traits d'encre) jusqu'au nœud
  for (const [mx, mz] of MASTS) {
    const g = groundHeight(mx, mz);
    const H = 0.3;
    strut(A, "anthracite", [mx, g - 0.004, mz], [mx, g + H, mz], 0.0045, 12);
    A.add("solaire", new THREE.BoxGeometry(0.075, 0.2, 0.004), { p: [mx, g + H - 0.12, mz], r: [0, PANEL_YAW, 0] });
    A.add("laiton", new THREE.CylinderGeometry(0.007, 0.007, 0.008, 14), { p: [mx, g + H + 0.004, mz] });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.3;
      const fx = mx + Math.cos(a) * 0.032;
      const fz = mz + Math.sin(a) * 0.032;
      strut(A, "anthracite", [fx, groundHeight(fx, fz), fz], [mx, g + 0.05, mz], 0.0022, 8, 50);
    }
    const pts: V3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = mx + (NODE.x - mx) * t;
      const z = mz + (NODE.z - mz) * t;
      pts.push([x, groundHeight(x, z) + 0.0025, z]);
    }
    A.polyline(pts);
  }

  // antenne parabolique tournée vers la Terre
  {
    const { x, z } = ANTENNA;
    strut(A, "alu", [x, G0 - 0.002, z], [x, G0 + 0.07, z], 0.004, 12);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      strut(A, "alu", [x + Math.cos(a) * 0.028, G0, z + Math.sin(a) * 0.028], [x, G0 + 0.03, z], 0.0022, 8, 50);
    }
    const dish = aimY([x, G0 + 0.072, z], [EARTH.x - x, EARTH.y - G0 - 0.072, EARTH.z - z]);
    A.add("ivoire", dishGeometry(0.038, 0.012, 0.0025), { m: dish });
    A.add("laiton", new THREE.CylinderGeometry(0.0014, 0.0014, 0.028, 6), { m: mul(dish, T([0, 0.016, 0])), edges: false });
    A.add("laiton", new THREE.CylinderGeometry(0.0045, 0.0035, 0.006, 14), { m: mul(dish, T([0, 0.031, 0])) });
  }

  // rover pressurisé (six roues) devant le sas
  {
    const F = at(ROVER.x, ROVER.z, ROVER.yaw);
    const wheel = new THREE.CylinderGeometry(0.013, 0.013, 0.009, 16);
    for (const wx of [-0.035, 0, 0.035]) for (const s of [-1, 1]) A.add("anthracite", wheel, { m: mul(F, T([wx, 0.013, s * 0.031], [Math.PI / 2, 0, 0])) });
    A.add("alu", new THREE.BoxGeometry(0.096, 0.01, 0.05), { m: mul(F, T([0, 0.023, 0])) });
    A.add("ivoire", new THREE.BoxGeometry(0.062, 0.028, 0.046), { m: mul(F, T([-0.006, 0.042, 0])) });
    A.add("ivoire", halfCylinderGeometry(0.062, 0.023, 16), { m: mul(F, T([-0.006, 0.056, 0])) });
    A.add("hublot", new THREE.BoxGeometry(0.004, 0.016, 0.034), { m: mul(F, T([0.026, 0.046, 0])) });
    A.add("anthracite", new THREE.BoxGeometry(0.022, 0.016, 0.04), { m: mul(F, T([-0.042, 0.036, 0])) });
    A.add("alu", new THREE.CylinderGeometry(0.0012, 0.0016, 0.045, 6), { m: mul(F, T([-0.03, 0.1, 0.012])), edges: false });
  }

  // tige fixe de la Terre (fourreau de laiton) et sa bague au sol
  A.add("laiton", new THREE.CylinderGeometry(0.0042, 0.0042, 0.42 - G0 + 0.002, 10), { p: [EARTH.x, (0.42 + G0 - 0.002) / 2, EARTH.z], edges: false });
  A.add("laiton", new THREE.CylinderGeometry(0.012, 0.015, 0.008, 18), { p: [EARTH.x, G0 + 0.002, EARTH.z] });

  // blocs rocheux
  const rocks: [number, number, number][] = [
    [-0.03, -0.41, 0.02],
    [0.02, -0.33, 0.013],
    [-0.43, 0.1, 0.018],
    [0.06, 0.44, 0.012],
    [-0.21, 0.42, 0.011],
    [-0.26, -0.31, 0.016],
    [0.43, 0.05, 0.015],
  ];
  const rnd = noise.n;
  rocks.forEach(([x, z, r], i) => {
    const s: V3 = [r * (1 + rnd(i * 3.1, 1) * 0.6), r * (0.55 + rnd(i * 5.7, 2) * 0.4), r * (1 + rnd(i * 1.9, 3) * 0.5)];
    A.add("roche", new THREE.IcosahedronGeometry(1, 0), { p: [x, groundHeight(x, z) + s[1] * 0.25, z], r: [rnd(i, 4) * 3, rnd(i, 5) * 6, rnd(i, 6) * 3], s, edges: 35 });
  });
  return A.build();
}

/** Partie mobile de la Terre : globe incliné, berceau, tige intérieure (repère : centre du globe). */
function buildEarth(): Built<Key> {
  const A = new Assembly<Key>(30);
  A.add("terre", new THREE.SphereGeometry(EARTH.r, 32, 16), { r: [0, 0.8, 0.41], edges: false });
  A.add("laiton", new THREE.CylinderGeometry(0.01, 0.004, 0.012, 16), { p: [0, -EARTH.r - 0.003, 0] });
  A.add("laiton", new THREE.CylinderGeometry(0.0026, 0.0026, 0.33, 8), { p: [0, -EARTH.r - 0.009 - 0.165, 0], edges: false });
  return A.build();
}

/* ───────────── Ressources partagées ───────────── */

/** Bande de la tranche située sous le cratère (lentille de glace). */
function iceRange(): { u0: number; u1: number } {
  const c = Math.atan2(CRATER.z, CRATER.x);
  const u = (((c / (Math.PI * 2)) % 1) + 1) % 1;
  return { u0: u - 0.07, u1: u + 0.07 };
}

const assets = once(() => {
  const ground = bakeBaseGround();
  const materials: Record<Key, THREE.Material> = {
    sol: matte({ color: "#ffffff", map: ground.map, normalMap: ground.normalMap, roughness: 0.96 }),
    tranche: matte({ color: "#ffffff", map: strataTexture(8, iceRange()), roughness: 0.95 }),
    dessous: matte({ color: TEINTES.anthracite, roughness: 0.9 }),
    ivoire: matte({ color: TEINTES.ivoire, roughness: 0.78 }),
    socle: matte({ color: "#d9d2c1", roughness: 0.9 }),
    alu: matte({ color: TEINTES.alu, roughness: 0.5, metalness: 0.3 }),
    anthracite: matte({ color: TEINTES.anthracite, roughness: 0.65, metalness: 0.15 }),
    laiton: matte({ color: TEINTES.laiton, roughness: 0.35, metalness: 0.75 }),
    solaire: matte({ color: "#ffffff", map: solarTexture(2, 7), roughness: 0.32, metalness: 0.25 }),
    hublot: matte({ color: "#4a3a26", emissive: "#ffb45a", emissiveIntensity: 1.1, roughness: 0.35 }),
    roche: matte({ color: TEINTES.roche, roughness: 0.95, flatShading: true }),
    terre: matte({ color: "#ffffff", map: earthTexture(5), roughness: 0.55 }),
  };
  return { materials, ink: inkMaterial(0.42), statics: buildStatic(), earth: buildEarth() };
});

const NO_CAST: readonly Key[] = ["hublot"];

/** Nombre de triangles de la maquette (contrôle du budget < 15 k). */
export const baseLunaireTriangles = () => {
  const a = assets();
  return a.statics.triangles + a.earth.triangles;
};

export default function BaseLunaire({ explode = 0 }: ExhibitProps) {
  const a = assets();
  const t = clamp01(explode);
  return (
    <group>
      <AssemblyView built={a.statics} materials={a.materials} ink={a.ink} noCast={NO_CAST} />
      <group position={[EARTH.x, EARTH.y + t * 0.14, EARTH.z]} rotation={[0, t * 1.2, 0]}>
        <AssemblyView built={a.earth} materials={a.materials} ink={a.ink} />
      </group>
    </group>
  );
}
