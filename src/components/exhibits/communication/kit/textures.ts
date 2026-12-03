/**
 * Textures procédurales partagées par les maquettes de la salle Communication.
 * Tout est généré côté client (CanvasTexture) ; sur le serveur les fonctions renvoient `null`.
 * Les UV des géométries du kit sont en mètres : `tile` = taille d'un motif en mètres (→ repeat = 1 / tile).
 */
import * as THREE from "three";
import {
  blurField,
  canUseDOM,
  ctx2d,
  grayCanvas,
  heightsOf,
  newCanvas,
  normalMapFromHeights,
  paintPixels,
  toTexture,
} from "./canvas";
import { clamp, fbm2, lerp, mulberry32, noise2, smoothstep } from "./noise";

export type TexSet = {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
};

export const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgba = (c: [number, number, number], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

/* ───────────── Bois clair (chêne) ───────────── */

export function woodTextures(
  seed: number,
  q = 1,
  tone: { light: string; dark: string } = { light: "#d8b784", dark: "#a8793f" },
  tile: [number, number] = [0.4, 0.2],
): TexSet | null {
  if (!canUseDOM()) return null;
  const lw = Math.round(512 * q);
  const lh = Math.round(256 * q);
  const W = lw * 2;
  const H = lh * 2;
  const L = rgb(tone.light);
  const D = rgb(tone.dark);
  const base = newCanvas(lw, lh);
  paintPixels(base, (x, y, o) => {
    const u = x / lw;
    const v = y / lh;
    const warp = fbm2(u * 2, v * 3, seed, 3, 2, 3);
    const rv = v * 12 + warp * 3.0 + 0.5 * fbm2(u * 4, v * 2, seed + 9, 2, 4, 2);
    const ring = rv - Math.floor(rv);
    const late = smoothstep(0.5, 0.92, ring) * (1 - smoothstep(0.92, 1, ring));
    const mott = fbm2(u * 6, v * 5, seed + 21, 3, 6, 5);
    const t = clamp(0.16 + 0.5 * late + 0.36 * (mott - 0.5));
    o[0] = lerp(L[0], D[0], t);
    o[1] = lerp(L[1], D[1], t);
    o[2] = lerp(L[2], D[2], t);
  });
  const c = newCanvas(W, H);
  const ctx = ctx2d(c);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(base, 0, 0, W, H);
  const rnd = mulberry32(seed + 77);
  ctx.lineCap = "round";
  const stroke = (x: number, y: number, len: number, dy: number, style: string, lw2: number) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = lw2;
    for (const ox of [0, -W]) {
      if (ox !== 0 && x + len <= W) continue;
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.lineTo(x + ox + len, y + dy);
      ctx.stroke();
    }
  };
  const nFibre = Math.round(2400 * q);
  for (let i = 0; i < nFibre; i++) {
    const dark = rnd() < 0.6;
    stroke(
      rnd() * W,
      rnd() * H,
      40 + rnd() * 260,
      (rnd() - 0.5) * 2,
      dark ? rgba(D, 0.05 + rnd() * 0.12) : `rgba(255,246,226,${0.04 + rnd() * 0.08})`,
      0.6 + rnd() * 1.1,
    );
  }
  const nPore = Math.round(900 * q);
  for (let i = 0; i < nPore; i++) {
    stroke(rnd() * W, rnd() * H, 4 + rnd() * 14, 0, rgba([70, 44, 20], 0.12 + rnd() * 0.22), 0.7 + rnd() * 0.7);
  }
  // hauteurs = canal rouge (les cernes foncés et les pores sont en creux)
  const hm = blurField(heightsOf(c), W, H, 1, true);
  const normal = normalMapFromHeights(hm, W, H, 5, true);
  const rough = new Float32Array(hm.length);
  for (let i = 0; i < rough.length; i++) rough[i] = clamp(0.62 + (0.5 - hm[i]) * 0.5, 0.35, 0.95);
  const rep: [number, number] = [1 / tile[0], 1 / tile[1]];
  return {
    map: toTexture(c, { srgb: true, wrap: true, repeat: rep }),
    normal: toTexture(normal, { wrap: true, repeat: rep }),
    rough: toTexture(grayCanvas(rough, W, H), { wrap: true, repeat: rep }),
  };
}

/* ───────────── Grès / pierre mouchetés (céramique, galet) ───────────── */

export interface SpeckleOpts {
  base: string;
  mottle: string;
  mottleAmt?: number;
  speck: string;
  speckAlpha?: number;
  /** Nombre de mouchetures par mètre carré de motif (≈ 300 000 = dense). */
  density?: number;
  grain?: number;
  normalStrength?: number;
  roughBase?: number;
  tile?: number;
  size?: number;
}

export function speckleTextures(seed: number, q: number, o: SpeckleOpts): TexSet | null {
  if (!canUseDOM()) return null;
  const S = Math.round((o.size ?? 512) * q);
  const tile = o.tile ?? 0.1;
  const B = rgb(o.base);
  const M = rgb(o.mottle);
  const mot = o.mottleAmt ?? 0.35;
  const grain = o.grain ?? 5;
  const rnd = mulberry32(seed + 5);
  const c = newCanvas(S, S);
  paintPixels(c, (x, y, px) => {
    const u = x / S;
    const v = y / S;
    const t = clamp((fbm2(u * 4, v * 4, seed, 4, 4, 4) - 0.5) * 2 * mot + 0.5 * mot);
    const g = (rnd() - 0.5) * grain;
    px[0] = lerp(B[0], M[0], t) + g;
    px[1] = lerp(B[1], M[1], t) + g;
    px[2] = lerp(B[2], M[2], t) + g;
  });
  const ctx = ctx2d(c);
  const sp = rgb(o.speck);
  const n = Math.round(((o.density ?? 90000) * tile * tile * q * q) / 1);
  for (let i = 0; i < n; i++) {
    const r = 0.35 + rnd() * rnd() * 1.6 * q;
    const x = rnd() * S;
    const y = rnd() * S;
    ctx.fillStyle = rgba(sp, (o.speckAlpha ?? 0.5) * (0.4 + rnd() * 0.6));
    for (const ox of [0, S, -S]) {
      for (const oy of [0, S, -S]) {
        if ((ox !== 0 && Math.abs(x + ox - S / 2) > S / 2 + r) || (oy !== 0 && Math.abs(y + oy - S / 2) > S / 2 + r)) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const hm = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) hm[y * S + x] = fbm2((x / S) * 16, (y / S) * 16, seed + 3, 3, 16, 16) * 0.8 + noise2((x / S) * 128, (y / S) * 128, seed + 4, 128, 128) * 0.2;
  }
  const normal = normalMapFromHeights(hm, S, S, o.normalStrength ?? 1.4, true);
  const rr = o.roughBase ?? 0.6;
  const rough = new Float32Array(S * S);
  for (let i = 0; i < rough.length; i++) rough[i] = clamp(rr + (hm[i] - 0.5) * 0.35);
  const rep: [number, number] = [1 / tile, 1 / tile];
  return {
    map: toTexture(c, { srgb: true, wrap: true, repeat: rep }),
    normal: toTexture(normal, { wrap: true, repeat: rep }),
    rough: toTexture(grayCanvas(rough, S, S), { wrap: true, repeat: rep }),
  };
}

/* ───────────── Stries longitudinales (gaine extrudée, cuivre, fils d'acier) ───────────── */

export interface StriationOpts {
  seed: number;
  /** Intensité du relief. */
  strength?: number;
  /** Nombre de stries sur la largeur de la texture. */
  lines?: number;
  /** Base de rugosité 0..1. */
  roughBase?: number;
  roughVar?: number;
  /** Répétitions autour (u) et le long (v, en 1/mètre). */
  repeat: [number, number];
  /** Couleur de base pour une carte de couleur (facultatif). */
  tint?: { base: string; var: string; amt: number };
}

export function striationTextures(o: StriationOpts, q = 1): { normal: THREE.CanvasTexture; rough: THREE.CanvasTexture; map: THREE.CanvasTexture | null } | null {
  if (!canUseDOM()) return null;
  const W = Math.round(256 * q);
  const H = Math.round(64 * q);
  const lines = o.lines ?? 48;
  const hm = new Float32Array(W * H);
  const rnd = mulberry32(o.seed);
  const col = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const u = x / W;
    col[x] = 0.5 * noise2(u * lines, 0.5, o.seed, lines, 1) + 0.35 * noise2(u * lines * 3.1, 3.5, o.seed + 1, Math.round(lines * 3.1), 1) + 0.15 * rnd();
  }
  for (let y = 0; y < H; y++) {
    const drift = (noise2(y / H * 4, 9.5, o.seed + 2, 4, 1) - 0.5) * 0.06;
    for (let x = 0; x < W; x++) hm[y * W + x] = clamp(col[x] + drift + (rnd() - 0.5) * 0.06);
  }
  const normal = normalMapFromHeights(hm, W, H, o.strength ?? 3, true);
  const rough = new Float32Array(hm.length);
  const rb = o.roughBase ?? 0.5;
  const rv = o.roughVar ?? 0.3;
  for (let i = 0; i < rough.length; i++) rough[i] = clamp(rb + (hm[i] - 0.5) * rv * 2);
  let map: THREE.CanvasTexture | null = null;
  if (o.tint) {
    const c = newCanvas(W, H);
    const b = rgb(o.tint.base);
    const v = rgb(o.tint.var);
    paintPixels(c, (x, y, px) => {
      const t = hm[y * W + x] * o.tint!.amt;
      px[0] = lerp(b[0], v[0], t);
      px[1] = lerp(b[1], v[1], t);
      px[2] = lerp(b[2], v[2], t);
    });
    map = toTexture(c, { srgb: true, wrap: true, repeat: o.repeat });
  }
  return {
    normal: toTexture(normal, { wrap: true, repeat: o.repeat }),
    rough: toTexture(grayCanvas(rough, W, H), { wrap: true, repeat: o.repeat }),
    map,
  };
}

/* ───────────── Toile de reliure (armure toile) ───────────── */

export function clothTextures(seed: number, q: number, color: string, tile = 0.04, threads = 80): TexSet | null {
  if (!canUseDOM()) return null;
  const S = Math.round(512 * q);
  const base = rgb(color);
  const pitch = S / threads;
  const hm = new Float32Array(S * S);
  const warpVar = new Float32Array(threads + 1);
  const weftVar = new Float32Array(threads + 1);
  const rnd = mulberry32(seed);
  for (let i = 0; i <= threads; i++) {
    warpVar[i] = 0.82 + rnd() * 0.36;
    weftVar[i] = 0.82 + rnd() * 0.36;
  }
  const c = newCanvas(S, S);
  paintPixels(c, (x, y, o) => {
    const i = Math.floor(x / pitch);
    const j = Math.floor(y / pitch);
    const fx = x / pitch - i;
    const fy = y / pitch - j;
    const warpOver = (i + j) % 2 === 0;
    const across = warpOver ? Math.sin(Math.PI * fx) : Math.sin(Math.PI * fy);
    const along = warpOver ? Math.sin(Math.PI * fy) : Math.sin(Math.PI * fx);
    const h = 0.52 + 0.34 * across + 0.14 * along;
    hm[y * S + x] = h;
    const tv = warpOver ? warpVar[i % threads] : weftVar[j % threads];
    const shade = (0.62 + 0.55 * h) * tv;
    const fine = 1 + (noise2(x * 0.7, y * 0.7, seed, 0, 0) - 0.5) * 0.14;
    o[0] = base[0] * shade * fine;
    o[1] = base[1] * shade * fine;
    o[2] = base[2] * shade * fine;
  });
  const normal = normalMapFromHeights(hm, S, S, 4.5, true);
  const rough = new Float32Array(hm.length);
  for (let i = 0; i < rough.length; i++) rough[i] = clamp(0.86 - hm[i] * 0.14);
  const rep: [number, number] = [1 / tile, 1 / tile];
  return {
    map: toTexture(c, { srgb: true, wrap: true, repeat: rep }),
    normal: toTexture(normal, { wrap: true, repeat: rep }),
    rough: toTexture(grayCanvas(rough, S, S), { wrap: true, repeat: rep }),
  };
}

/* ───────────── Halo radial (lumière portée, additif) ───────────── */

export function radialGlowTexture(stops: Array<[number, string]>, size = 256): THREE.CanvasTexture | null {
  if (!canUseDOM()) return null;
  const c = newCanvas(size, size);
  const ctx = ctx2d(c);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [t, col] of stops) g.addColorStop(t, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTexture(c, { srgb: true, aniso: 1 });
}
