"use client";

/**
 * Convention relative aux droits des personnes handicapées (2006) — livre d'exposition ouvert.
 * Toile indigo, coins de laiton, signet ruban, pages épaisses ; sur la page de droite, des cellules braille
 * en relief (points hémisphériques instanciés) ; sur un pupitre bas en chêne. ≈ 30 cm d'ouverture.
 * Repère : origine = centre de la base du pupitre, +Y vers le haut, tête du livre vers -Z (fond de la salle).
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { COLORS } from "@/components/three/palette";
import { useQuality } from "@/lib/quality";
import { useRef } from "react";
import { useAssets, useSharedTextures } from "./kit/assets";
import { applyRaking, useRakingUniforms, type RakeUniforms } from "./kit/raking";
import { blurField, canUseDOM, ctx2d, newCanvas, normalMapFromHeights, paintPixels, toTexture, type Disposable } from "./kit/canvas";
import { layoutBraille, type BrailleLine } from "./kit/braille";
import { MeshBuilder, domeGeometry, extrudeShape, mergeGeos, slabGeometry, sweepProfile } from "./kit/geometry";
import { fbm2, hash1, mulberry32, noise2, smoothstep } from "./kit/noise";
import { clothTextures, rgb, woodTextures, type TexSet } from "./kit/textures";

/* ───────────── Dimensions (mètres) ───────────── */
const WP = 0.145; // largeur d'une page
const DP = 0.205; // hauteur d'une page (tête → pied)
const SQ = 0.011; // chasses : dépassement des plats autour des pages
const TB = 0.0052; // épaisseur d'un plat de reliure
const TH = 0.028; // épaisseur du bloc de pages, de chaque côté
const GUT = 0.009; // fond du pli au-dessus des plats
const HING = 0.0025; // demi-écart entre les plats (charnière)
const WB = WP + SQ - HING; // largeur d'un plat
const DB = DP + 2 * SQ; // hauteur d'un plat

/* Braille « d'exposition » : points un peu plus gros que la norme, pour être lisibles à l'écran. */
const R_DOT = 0.001;
const DOT_SP = 0.003; // écart entre points d'une cellule
const CELL_PITCH = 0.008; // d'une cellule à l'autre
const LINE_PITCH = 0.015; // d'une ligne à l'autre
const CELLS = 14;
const INNER_MARGIN = 0.026; // marge côté pli
const OUTER_MARGIN = 0.013;
const TOP_MARGIN = 0.026;

/* Pupitre incliné */
const ANG = (13 * Math.PI) / 180;
const COS = Math.cos(ANG);
const SIN = Math.sin(ANG);
const LW = 0.372; // largeur du pupitre
const LD = 0.28; // profondeur horizontale
const HF = 0.032; // hauteur au bord avant
const HB = HF + LD * Math.tan(ANG); // hauteur au fond
const BASE_H = 0.007; // socle en retrait (joint d'ombre sous la cale)
const M_Y = (HF + HB) / 2 + BASE_H; // milieu de la pente
const LS = LD / COS; // longueur de la pente
const S_FRONT = LS / 2;
const LIP_W = 0.012;
const LIP_H = 0.0085;
const S_TAIL = S_FRONT - LIP_W - 0.004; // bord du pied du livre le long de la pente
const S_C = S_TAIL - (DP / 2 + SQ); // centre du livre le long de la pente

/** Point de la pente (s le long, h perpendiculaire) → repère de la scène. */
const slopeToWorld = (s: number, h: number) => new THREE.Vector3(0, M_Y - s * SIN + h * COS, s * COS + h * SIN);
const BOOK_POS = slopeToWorld(S_C, 0);

/** Hauteur de la surface d'une page à la distance xa du pli (m) et à la cote z (repère du livre). */
function pageH(xa: number, z: number): number {
  const e = 0.0032;
  const xs = Math.sqrt(xa * xa + e * e) - e; // fond du pli arrondi
  const u = Math.min(1, Math.max(0, xs / WP));
  const base = GUT + (TH - GUT) * (1 - Math.pow(1 - u, 4));
  const belly = 0.0014 * Math.pow(Math.sin(Math.PI * u), 2);
  const droop = -0.0012 * Math.pow(u, 4);
  const zz = z / (DP / 2);
  const zDroop = -0.0007 * Math.pow(Math.abs(zz), 4);
  return TB + base + belly + droop + zDroop;
}

/* ───────────── Texte braille des deux pages ───────────── */
const RIGHT_LINES: BrailleLine[] = [
  { text: "article 21", center: true },
  { text: "" },
  { text: "chacun a le" },
  { text: "droit de lire," },
  { text: "de recevoir et" },
  { text: "de partager" },
  { text: "des idées et" },
  { text: "des savoirs." },
  { text: "" },
  { text: "" },
  { text: "44", right: true },
];
const LEFT_LINES: BrailleLine[] = [
  { text: "convention", center: true },
  { text: "relative aux", center: true },
  { text: "droits des", center: true },
  { text: "personnes", center: true },
  { text: "handicapées", center: true },
  { text: "" },
  { text: "13 decembre", center: true },
  { text: "2006", center: true },
  { text: "" },
  { text: "" },
  { text: "43" },
];

interface DotXZ {
  xa: number; // distance au pli
  z: number;
}

/** Positions des points (distance au pli, cote z) ; `mirror` : page de gauche, qui se lit vers le pli. */
function dotPositions(lines: BrailleLine[], mirror: boolean): DotXZ[] {
  const z0 = -DP / 2 + TOP_MARGIN;
  return layoutBraille(lines, CELLS).map((d) => {
    const along = d.cell * CELL_PITCH + d.col * DOT_SP;
    return {
      xa: mirror ? WP - OUTER_MARGIN - along : INNER_MARGIN + along,
      z: z0 + d.line * LINE_PITCH + d.row * DOT_SP,
    };
  });
}

/* ───────────── Textures ───────────── */

interface PageTex {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
}

function pageTextures(q: number, seed: number, dots: DotXZ[], bumpDots: boolean): PageTex | null {
  if (!canUseDOM()) return null;
  const W = Math.round(768 * q);
  const H = Math.round((W * DP) / WP);
  const c = newCanvas(W, H);
  const ctx = ctx2d(c);
  const paper = rgb("#bfb294");
  ctx.fillStyle = "#bfb294";
  ctx.fillRect(0, 0, W, H);
  // marbrures très douces du papier
  const lw = Math.max(48, W >> 3);
  const lh = Math.max(48, H >> 3);
  const low = newCanvas(lw, lh);
  paintPixels(low, (x, y, o) => {
    const n = fbm2((x / lw) * 5, (y / lh) * 7, seed, 4);
    const k = 0.94 + 0.09 * n;
    o[0] = paper[0] * k;
    o[1] = paper[1] * k;
    o[2] = paper[2] * (k - 0.015);
  });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(low, 0, 0, W, H);
  // fibres
  const rnd = mulberry32(seed + 3);
  ctx.lineCap = "round";
  const nFib = Math.round(2200 * q);
  for (let i = 0; i < nFib; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 3 + rnd() * 16;
    const a = rnd() * Math.PI * 2;
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(140,112,70,${0.04 + rnd() * 0.07})` : `rgba(255,252,240,${0.05 + rnd() * 0.09})`;
    ctx.lineWidth = 0.6 + rnd() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // ombre portée par la courbure du pli (la colonne 0 est toujours le pli)
  const fold = ctx.createLinearGradient(0, 0, W * 0.44, 0);
  fold.addColorStop(0, "rgba(54,38,18,0.68)");
  fold.addColorStop(0.05, "rgba(54,38,18,0.46)");
  fold.addColorStop(0.15, "rgba(54,38,18,0.24)");
  fold.addColorStop(0.3, "rgba(54,38,18,0.08)");
  fold.addColorStop(1, "rgba(54,38,18,0)");
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, W * 0.44, H);
  // tranche extérieure et têtes : légère retombée de la feuille
  const rim = ctx.createLinearGradient(W * 0.93, 0, W, 0);
  rim.addColorStop(0, "rgba(90,70,40,0)");
  rim.addColorStop(1, "rgba(90,70,40,0.2)");
  ctx.fillStyle = rim;
  ctx.fillRect(W * 0.93, 0, W * 0.07, H);
  for (const [y0, y1, a0, a1] of [
    [0, H * 0.035, 0.16, 0],
    [H * 0.965, H, 0, 0.16],
  ] as const) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(90,70,40,${a0})`);
    g.addColorStop(1, `rgba(90,70,40,${a1})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, y1 - y0);
  }
  // halos de contact sous chaque point (lumière rasante cuite dans le papier)
  const rpx = (R_DOT / WP) * W;
  for (const d of dots) {
    const px = (d.xa / WP) * W;
    const py = (d.z / DP + 0.5) * H;
    const rr = rpx * 2.4;
    const gr = ctx.createRadialGradient(px, py, rpx * 0.6, px, py, rr);
    const ha = bumpDots ? 0.2 : 0.38;
    gr.addColorStop(0, `rgba(50,34,14,${ha})`);
    gr.addColorStop(0.45, `rgba(50,34,14,${ha * 0.38})`);
    gr.addColorStop(1, "rgba(50,34,14,0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(px, py, rr, 0, Math.PI * 2);
    ctx.fill();
  }

  // relief : grain du papier ; page de gauche : les points sont aussi gravés dans la carte de normales
  const nw = W;
  const nh = H;
  let hm: Float32Array = new Float32Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      hm[y * nw + x] = 0.5 + (noise2(x * 0.55, y * 0.55, seed + 9) - 0.5) * 0.02 + (rnd() - 0.5) * 0.012 + (noise2(x * 0.06, y * 0.06, seed + 11) - 0.5) * 0.02;
    }
  }
  hm = blurField(hm, nw, nh, 1, false);
  if (bumpDots) {
    for (const d of dots) {
      const cx = (d.xa / WP) * nw;
      const cy = (d.z / DP + 0.5) * nh;
      const r = rpx;
      for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
        for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
          if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
          const rho = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
          if (rho < 1) hm[y * nw + x] += (1 - rho * rho) * 0.9;
        }
      }
    }
  }
  const normal = normalMapFromHeights(hm, nw, nh, bumpDots ? 3.4 : 1.2, false);
  return { map: toTexture(c, { srgb: true }), normal: toTexture(normal, {}) };
}

/** Tranche des feuilles : groupes de feuilles séparés par un filet d'ombre (12 par motif de 19 mm). */
function edgeTexture(q: number, seed: number): THREE.CanvasTexture | null {
  if (!canUseDOM()) return null;
  const W = 64;
  const H = Math.round(256 * q);
  const c = newCanvas(W, H);
  const ctx = ctx2d(c);
  const bands = 12;
  const bh = H / bands;
  const rnd = mulberry32(seed);
  for (let b = 0; b < bands; b++) {
    const k = 0.95 + rnd() * 0.07;
    ctx.fillStyle = `rgb(${(190 * k) | 0},${(178 * k) | 0},${(150 * k) | 0})`;
    ctx.fillRect(0, b * bh, W, bh + 1);
    const g = ctx.createLinearGradient(0, b * bh, 0, (b + 1) * bh);
    g.addColorStop(0, "rgba(110,88,54,0.62)");
    g.addColorStop(0.2, "rgba(110,88,54,0.08)");
    g.addColorStop(0.8, "rgba(255,250,235,0)");
    g.addColorStop(1, "rgba(255,250,235,0.3)");
    ctx.fillStyle = g;
    ctx.fillRect(0, b * bh, W, bh);
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const y = rnd() * H;
    const x = rnd() * W;
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(120,96,60,${0.05 + rnd() * 0.08})` : `rgba(255,250,236,${0.06 + rnd() * 0.08})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6 + rnd() * 26, y + (rnd() - 0.5) * 0.8);
    ctx.stroke();
  }
  return toTexture(c, { srgb: true, wrap: true });
}

/** Gros-grain du signet : fines côtes transversales (carte de normales). */
function ribTexture(): THREE.CanvasTexture | null {
  if (!canUseDOM()) return null;
  const W = 16;
  const H = 64;
  const hm = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) hm[y * W + x] = 0.5 + 0.5 * Math.sin((y / H) * Math.PI * 2 * 8) + (noise2(x * 1.3, y * 0.7, 3, W, 0) - 0.5) * 0.3;
  }
  return toTexture(normalMapFromHeights(hm, W, H, 1.8, true), { wrap: true, repeat: [1 / 0.008, 1 / 0.01] });
}

/* ───────────── Géométries ───────────── */

function buildPageBlock(side: 1 | -1, seed: number) {
  const nx = 34;
  const nz = 14;
  const ROWS = 22;
  const xAt = (i: number) => WP * Math.pow(i / nx, 1.4);
  const zAt = (j: number) => (j / nz - 0.5) * DP;
  const top = new MeshBuilder();
  const e = 0.0005;
  for (let j = 0; j <= nz; j++) {
    const z = zAt(j);
    for (let i = 0; i <= nx; i++) {
      const xa = xAt(i);
      const xl = Math.max(0, xa - e);
      const xr = xa + e;
      const dydx = (pageH(xr, z) - pageH(xl, z)) / (xr - xl);
      const dydz = (pageH(xa, z + e) - pageH(xa, z - e)) / (2 * e);
      const nxv = -side * dydx;
      const nzv = -dydz;
      const l = Math.hypot(nxv, 1, nzv);
      top.v(side * xa, pageH(xa, z), z, nxv / l, 1 / l, nzv / l, xa / WP, 0.5 - z / DP);
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      top.quad(a, a + 1, a + 1 + (nx + 1), a + (nx + 1));
    }
  }
  const walls = new MeshBuilder();
  const vScale = 1 / 0.0192;
  // tranche extérieure (fil des feuilles, légèrement irrégulière)
  for (let r = 0; r <= ROWS; r++) {
    const f = r / ROWS;
    for (let j = 0; j <= nz; j++) {
      const z = zAt(j);
      const y = TB + (pageH(WP, z) - TB) * f;
      const fade = 1 - smoothstep(0.85, 1, f);
      const off = fade * ((hash1(r, seed) - 0.5) * 0.0009 + 0.0007 * (1 - Math.pow(2 * (j / nz) - 1, 2)));
      walls.v(side * (WP + off), y, z, side, 0, 0, z * 8, (y - TB) * vScale);
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let j = 0; j < nz; j++) {
      const a = r * (nz + 1) + j;
      walls.quad(a, a + 1, a + 1 + (nz + 1), a + (nz + 1));
    }
  }
  // têtes et pieds
  for (const zs of [-1, 1]) {
    const z = (zs * DP) / 2;
    const i0 = walls.pos.length / 3;
    for (let i = 0; i <= nx; i++) {
      const xa = xAt(i);
      const yt = pageH(xa, z);
      walls.v(side * xa, TB, z, 0, 0, zs, xa * 4, 0);
      walls.v(side * xa, yt, z, 0, 0, zs, xa * 4, (yt - TB) * vScale);
    }
    for (let i = 0; i < nx; i++) {
      const a = i0 + 2 * i;
      walls.quad(a, a + 2, a + 3, a + 1);
    }
  }
  return { top: top.build(), walls: walls.build() };
}

/** Coin de laiton : plaque triangulaire à hypoténuse concave + rabats sur la tranche ; coin du plat à l'origine, u → +x, v → +z. */
function buildCorner(): THREE.BufferGeometry {
  const L = 0.026;
  const rc = 0.0025;
  const T = 0.0009;
  const W2 = 0.0007;
  const sh = new THREE.Shape();
  sh.moveTo(rc, 0);
  sh.lineTo(L, 0);
  sh.quadraticCurveTo(L * 0.3, L * 0.3, 0, L);
  sh.lineTo(0, rc);
  sh.quadraticCurveTo(0, 0, rc, 0);
  const plate = extrudeShape(sh, T, 0.00025, 1, 10);
  plate.rotateX(Math.PI / 2);
  plate.translate(0, T + TB, 0);
  const hS = TB + T;
  const lenU = 0.017;
  const boxU = new THREE.BoxGeometry(lenU - rc, hS, W2).translate(rc + (lenU - rc) / 2, hS / 2, -W2 / 2);
  const boxV = new THREE.BoxGeometry(W2, hS, lenU - rc).translate(-W2 / 2, hS / 2, rc + (lenU - rc) / 2);
  const shell = new THREE.CylinderGeometry(rc + W2 / 2, rc + W2 / 2, hS, 7, 1, true, Math.PI, Math.PI / 2).translate(rc, hS / 2, rc);
  const g = mergeGeos([plate, boxU, boxV, shell]);
  [plate, boxU, boxV, shell].forEach((x) => x.dispose());
  return g;
}

/** Coin du pupitre : cale biseautée en chêne (profil latéral extrudé dans la largeur). */
function buildWedge(): THREE.BufferGeometry {
  const bv = 0.0025;
  const t = Math.tan(ANG);
  const sh = new THREE.Shape();
  const zf = LD / 2 - bv;
  const zb = -LD / 2 + bv;
  const yTop = (z: number) => HF + (LD / 2 - z) * t - bv / COS;
  sh.moveTo(zb, bv);
  sh.lineTo(zf, bv);
  sh.lineTo(zf, yTop(zf));
  sh.lineTo(zb, yTop(zb));
  sh.lineTo(zb, bv);
  const g = extrudeShape(sh, LW, bv, 2, 8);
  g.rotateY(-Math.PI / 2);
  g.translate(LW / 2, BASE_H, 0);
  return g;
}

/** Trajet du signet : dans le pli, sur la tranche du pied, au-dessus de la lèvre de laiton, puis retombée. */
function ribbonPath(): THREE.Vector3[] {
  const bw = (x: number, y: number, z: number) =>
    new THREE.Vector3(x, BOOK_POS.y + y * COS - z * SIN, BOOK_POS.z + y * SIN + z * COS);
  const pts: THREE.Vector3[] = [];
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const z = -DP / 2 + 0.0005 + ((DP - 0.0085) * i) / n;
    pts.push(bw(0, pageH(0, z) + 0.0004, z));
  }
  const yg = pageH(0, DP / 2);
  pts.push(bw(0, yg + 0.0002, DP / 2 - 0.0014));
  pts.push(bw(0, yg - 0.001, DP / 2 + 0.0006));
  pts.push(bw(0, yg - 0.004, DP / 2 + 0.0016));
  pts.push(bw(0, TB + 0.0018, DP / 2 + 0.0030));
  pts.push(bw(0, TB + 0.0008, DP / 2 + 0.0062));
  pts.push(slopeToWorld(S_TAIL + 0.0016, TB + 0.0016));
  pts.push(slopeToWorld(S_TAIL + 0.0033, 0.0058));
  pts.push(slopeToWorld(S_TAIL + 0.0040, LIP_H - 0.0009));
  pts.push(slopeToWorld(S_TAIL + 0.0050, LIP_H + 0.0006));
  pts.push(slopeToWorld(S_TAIL + 0.0075, LIP_H + 0.0007));
  pts.push(slopeToWorld(S_FRONT - 0.003, LIP_H + 0.0007));
  pts.push(slopeToWorld(S_FRONT - 0.0008, LIP_H + 0.0003));
  const f0 = slopeToWorld(S_FRONT + 0.0006, LIP_H - 0.0016);
  pts.push(f0);
  for (const [dy, dz] of [
    [-0.0035, 0.0007],
    [-0.01, 0.0012],
    [-0.0185, 0.0014],
    [-0.027, 0.0015],
  ] as const) {
    pts.push(f0.clone().add(new THREE.Vector3(0, dy, dz)));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  return curve.getPoints(150);
}

function buildRibbon(): THREE.BufferGeometry {
  const path = ribbonPath();
  const w = 0.0078;
  const g = sweepProfile(
    path,
    [
      { o: -w / 2, h: 0, no: 0, nh: 1 },
      { o: 0, h: 0, no: 0, nh: 1 },
      { o: w / 2, h: 0, no: 0, nh: 1 },
    ],
    { side: new THREE.Vector3(1, 0, 0) },
  );
  // queue d'aronde : le point central de la dernière rangée remonte le long du ruban
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const m = path.length;
  const last = path[m - 1];
  const prev = path[m - 2];
  const dir = last.clone().sub(prev).normalize();
  const idx = (m - 1) * 3 + 1;
  pos.setXYZ(idx, pos.getX(idx) - dir.x * 0.0052, pos.getY(idx) - dir.y * 0.0052, pos.getZ(idx) - dir.z * 0.0052);
  pos.needsUpdate = true;
  return g;
}

/* ───────────── Assemblage des ressources ───────────── */

function makeAssets(q: number, wood: TexSet | null, cloth: TexSet | null, rake: RakeUniforms) {
  const dispose: Disposable[] = [];
  const keep = <T extends Disposable>(x: T): T => {
    dispose.push(x);
    return x;
  };

  const rightDots = dotPositions(RIGHT_LINES, false);
  const leftDots = dotPositions(LEFT_LINES, true);
  const texR = pageTextures(q, 21, rightDots, false);
  const texL = pageTextures(q, 33, leftDots, true);
  const edge = edgeTexture(q, 5);
  const rib = ribTexture();
  [texR?.map, texR?.normal, texL?.map, texL?.normal, edge, rib].forEach((t) => keep(t ?? null));

  const blockR = buildPageBlock(1, 3);
  const blockL = buildPageBlock(-1, 8);
  const board = keep(slabGeometry(WB, DB, TB, 0.0028, 0.0008, 2));
  const spine = keep(slabGeometry(2 * HING + 0.009, DB, TB * 0.5, 0.0012, 0.0005, 1));
  const corner = keep(buildCorner());
  const wedge = keep(buildWedge());
  const lip = keep(slabGeometry(LW - 0.026, LIP_W, LIP_H, 0.0022, 0.0012, 2));
  const base = keep(slabGeometry(LW - 0.016, LD - 0.016, BASE_H, 0.005, 0.0014, 2));
  const ribbon = keep(buildRibbon());
  [blockR.top, blockR.walls, blockL.top, blockL.walls].forEach((g) => keep(g));

  const mats = {
    pageR: keep(
      applyRaking(new THREE.MeshPhysicalMaterial({
        map: texR?.map ?? null,
        normalMap: texR?.normal ?? null,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.92,
        sheen: 0.35,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color("#fff1d2"),
      }), rake),
    ),
    pageL: keep(
      applyRaking(new THREE.MeshPhysicalMaterial({
        map: texL?.map ?? null,
        normalMap: texL?.normal ?? null,
        normalScale: new THREE.Vector2(1, 1),
        roughness: 0.92,
        sheen: 0.35,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color("#fff1d2"),
      }), rake),
    ),
    edge: keep(applyRaking(new THREE.MeshStandardMaterial({ map: edge, roughness: 0.95, color: "#ffffff" }), rake)),
    cloth: keep(
      new THREE.MeshStandardMaterial({
        map: cloth?.map ?? null,
        normalMap: cloth?.normal ?? null,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: cloth?.rough ?? null,
        roughness: 1,
        envMapIntensity: 0.45,
        color: cloth ? "#ffffff" : "#141a52",
      }),
    ),
    brass: keep(new THREE.MeshStandardMaterial({ color: COLORS.brass500, metalness: 1, roughness: 0.42, envMapIntensity: 1.0 })),
    wood: keep(
      new THREE.MeshStandardMaterial({
        map: wood?.map ?? null,
        normalMap: wood?.normal ?? null,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: wood?.rough ?? null,
        roughness: 1,
        color: wood ? "#e6dcd0" : "#8a6238",
        envMapIntensity: 0.4,
      }),
    ),
    base: keep(new THREE.MeshStandardMaterial({ color: "#241c15", roughness: 0.55, metalness: 0.25, envMapIntensity: 0.7 })),
    dot: keep(applyRaking(new THREE.MeshStandardMaterial({ color: "#d9cdb0", roughness: 0.5 }), rake)),
    ribbon: keep(
      new THREE.MeshPhysicalMaterial({
        color: "#173b30",
        roughness: 0.55,
        sheen: 1,
        sheenColor: new THREE.Color("#7fb89f"),
        sheenRoughness: 0.5,
        normalMap: rib,
        normalScale: new THREE.Vector2(0.6, 0.6),
        side: THREE.DoubleSide,
      }),
    ),
  };

  // points braille instanciés sur la page de droite
  const domeGeo = keep(domeGeometry(8, 2, 0.62));
  const dots = new THREE.InstancedMesh(domeGeo, mats.dot, rightDots.length);
  const m4 = new THREE.Matrix4();
  const qn = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3(R_DOT, R_DOT, R_DOT);
  const n = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const e = 0.0005;
  rightDots.forEach((d, i) => {
    const dydx = (pageH(d.xa + e, d.z) - pageH(Math.max(0, d.xa - e), d.z)) / (d.xa + e - Math.max(0, d.xa - e));
    const dydz = (pageH(d.xa, d.z + e) - pageH(d.xa, d.z - e)) / (2 * e);
    n.set(-dydx, 1, -dydz).normalize();
    qn.setFromUnitVectors(up, n);
    p.set(d.xa, pageH(d.xa, d.z) - 0.00012, d.z);
    m4.compose(p, qn, sc);
    dots.setMatrixAt(i, m4);
  });
  dots.instanceMatrix.needsUpdate = true;
  dots.frustumCulled = false;
  dots.castShadow = false;
  dots.receiveShadow = false;
  keep(dots);

  return {
    value: { blockR, blockL, board, spine, corner, wedge, lip, base, ribbon, mats, dots },
    dispose,
  };
}

/* ───────────── Composant ───────────── */

const CORNERS: Array<{ x: number; z: number; ry: number }> = [
  { x: WP + SQ, z: DP / 2 + SQ, ry: Math.PI },
  { x: WP + SQ, z: -(DP / 2 + SQ), ry: -Math.PI / 2 },
  { x: -(WP + SQ), z: DP / 2 + SQ, ry: Math.PI / 2 },
  { x: -(WP + SQ), z: -(DP / 2 + SQ), ry: 0 },
];

export default function LivreBraille(_props: ExhibitProps) {
  const { tier } = useQuality();
  const q = tier === "low" ? 0.6 : 1;
  const wood = useSharedTextures(`oak-${q}`, () => woodTextures(11, q, { light: "#a38963", dark: "#6c5236" }));
  const cloth = useSharedTextures(`cloth-indigo-${q}`, () => clothTextures(5, q, "#1a2162"));
  const root = useRef<THREE.Group>(null);
  // lumière rasante venant de la gauche, très basse (≈ 6° au-dessus du plan de la page)
  const rake = useRakingUniforms(root, [-0.98, 0.1, 0.06], "#ffd6a0", 0.55);
  const A = useAssets(() => makeAssets(q, wood, cloth, rake), [q, wood, cloth, rake]);
  const lipPos = slopeToWorld(S_FRONT - LIP_W / 2, 0);

  return (
    <group ref={root}>
      {/* pupitre */}
      <mesh geometry={A.base} material={A.mats.base} receiveShadow />
      <mesh geometry={A.wedge} material={A.mats.wood} castShadow receiveShadow />
      <mesh geometry={A.lip} material={A.mats.brass} position={lipPos} rotation={[ANG, 0, 0]} castShadow receiveShadow />

      {/* livre ouvert, posé sur la pente */}
      <group position={BOOK_POS} rotation={[ANG, 0, 0]}>
        <mesh geometry={A.board} material={A.mats.cloth} position={[HING + WB / 2, 0, 0]} castShadow receiveShadow />
        <mesh geometry={A.board} material={A.mats.cloth} position={[-(HING + WB / 2), 0, 0]} castShadow receiveShadow />
        <mesh geometry={A.spine} material={A.mats.cloth} />
        {CORNERS.map((c, i) => (
          <mesh key={i} geometry={A.corner} material={A.mats.brass} position={[c.x, 0, c.z]} rotation={[0, c.ry, 0]} castShadow />
        ))}
        <mesh geometry={A.blockR.top} material={A.mats.pageR} castShadow />
        <mesh geometry={A.blockR.walls} material={A.mats.edge} castShadow />
        <mesh geometry={A.blockL.top} material={A.mats.pageL} castShadow />
        <mesh geometry={A.blockL.walls} material={A.mats.edge} castShadow />
        <primitive object={A.dots} />
      </group>

      {/* signet ruban (coordonnées de la scène) */}
      <mesh geometry={A.ribbon} material={A.mats.ribbon} castShadow />
    </group>
  );
}
