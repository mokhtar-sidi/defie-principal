/**
 * Textures procédurales (canvas 2D) des maquettes heros-B : feuille isolante froissée, cellules solaires,
 * tranche de régolithe, Terre, sol lunaire « cuit » (couleur + relief fin en carte de normales).
 * Aucune ressource réseau ; tout est créé côté client, à la première demande.
 */
import * as THREE from "three";
import { clamp01, makeNoise, mulberry32, smoothstep } from "./kit";

export type RGB = [number, number, number];

export function hexRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function canvas2d(w: number, h: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  return ctx ? { c, ctx } : null;
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, repeat: boolean, aniso = 8): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Carte de normales (espace tangent, convention OpenGL) d'un champ de hauteurs (mètres), pas en mètres par pixel. */
function normalCanvas(h: Float32Array, w: number, hh: number, metersPerPx: number, strength: number, wrap: boolean): HTMLCanvasElement | null {
  const cv = canvas2d(w, hh);
  if (!cv) return null;
  const img = cv.ctx.createImageData(w, hh);
  const k = strength / (2 * metersPerPx);
  for (let y = 0; y < hh; y++) {
    const yu = wrap ? (y - 1 + hh) % hh : Math.max(0, y - 1);
    const yd = wrap ? (y + 1) % hh : Math.min(hh - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xl = wrap ? (x - 1 + w) % w : Math.max(0, x - 1);
      const xr = wrap ? (x + 1) % w : Math.min(w - 1, x + 1);
      const nx = -(h[y * w + xr] - h[y * w + xl]) * k;
      const ny = (h[yd * w + x] - h[yu * w + x]) * k; // la ligne 0 du canvas est en haut (v = 1)
      const inv = 1 / Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      img.data[i] = (nx * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = (inv * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  cv.ctx.putImageData(img, 0, 0);
  return cv.c;
}

/* ───────────────────────── Feuille isolante (MLI) froissée ───────────────────────── */

/**
 * Facettes de Voronoï inclinées au hasard (feuille d'or froissée), avec plis plus sombres.
 * `map` est en niveaux de gris (la teinte dorée vient du matériau) ; les deux cartes se répètent.
 */
export function foilMaps(seed = 11): { map: THREE.CanvasTexture | null; normalMap: THREE.CanvasTexture | null } {
  const S = 256;
  const G = 7;
  const col = canvas2d(S, S);
  const nor = canvas2d(S, S);
  if (!col || !nor) return { map: null, normalMap: null };
  const rnd = mulberry32(seed);
  const cx = new Float32Array(G * G);
  const cy = new Float32Array(G * G);
  const tx = new Float32Array(G * G);
  const ty = new Float32Array(G * G);
  const sh = new Float32Array(G * G);
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      const k = j * G + i;
      cx[k] = (i + 0.12 + rnd() * 0.76) / G;
      cy[k] = (j + 0.12 + rnd() * 0.76) / G;
      tx[k] = (rnd() - 0.5) * 0.95;
      ty[k] = (rnd() - 0.5) * 0.95;
      sh[k] = 0.8 + rnd() * 0.3;
    }
  const ci = col.ctx.createImageData(S, S);
  const ni = nor.ctx.createImageData(S, S);
  for (let py = 0; py < S; py++)
    for (let px = 0; px < S; px++) {
      const u = (px + 0.5) / S;
      const v = (py + 0.5) / S;
      const gi = Math.floor(u * G);
      const gj = Math.floor(v * G);
      let d1 = 9;
      let d2 = 9;
      let best = 0;
      for (let oj = -1; oj <= 1; oj++)
        for (let oi = -1; oi <= 1; oi++) {
          const ii = (gi + oi + G) % G;
          const jj = (gj + oj + G) % G;
          const k = jj * G + ii;
          // voisin « replié » de l'autre côté de la tuile : on décale son centre d'une tuile
          const dx = cx[k] + Math.floor((gi + oi) / G) - u;
          const dy = cy[k] + Math.floor((gj + oj) / G) - v;
          const d = Math.hypot(dx, dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            best = k;
          } else if (d < d2) d2 = d;
        }
      const crease = smoothstep(0, 0.018, d2 - d1);
      const i4 = (py * S + px) * 4;
      const g = Math.round(255 * clamp01(sh[best] * (0.72 + 0.28 * crease)));
      ci.data[i4] = ci.data[i4 + 1] = ci.data[i4 + 2] = g;
      ci.data[i4 + 3] = 255;
      const nx = tx[best] * crease;
      const ny = ty[best] * crease;
      const inv = 1 / Math.hypot(nx, ny, 1);
      ni.data[i4] = (nx * inv * 0.5 + 0.5) * 255;
      ni.data[i4 + 1] = (ny * inv * 0.5 + 0.5) * 255;
      ni.data[i4 + 2] = (inv * 0.5 + 0.5) * 255;
      ni.data[i4 + 3] = 255;
    }
  col.ctx.putImageData(ci, 0, 0);
  nor.ctx.putImageData(ni, 0, 0);
  return { map: toTexture(col.c, true, true), normalMap: toTexture(nor.c, false, true) };
}

/* ───────────────────────── Cellules solaires ───────────────────────── */

/** Panneau solaire : cellules indigo, rainures claires, cadre ivoire. `cols` × `rows` cellules. */
export function solarTexture(cols = 4, rows = 6): THREE.CanvasTexture | null {
  const W = 256;
  const H = 384;
  const cv = canvas2d(W, H);
  if (!cv) return null;
  const { ctx } = cv;
  ctx.fillStyle = "#d9d1bf";
  ctx.fillRect(0, 0, W, H);
  const m = 10;
  ctx.fillStyle = "#3d4384";
  ctx.fillRect(m, m, W - 2 * m, H - 2 * m);
  const gap = 4;
  const cw = (W - 2 * m - gap * (cols + 1)) / cols;
  const ch = (H - 2 * m - gap * (rows + 1)) / rows;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = m + gap + i * (cw + gap);
      const y = m + gap + j * (ch + gap);
      const g = ctx.createLinearGradient(x, y, x + cw, y + ch);
      g.addColorStop(0, "#252a5e");
      g.addColorStop(1, "#171a3d");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = "rgba(160,170,230,0.18)";
      for (let b = 1; b < 3; b++) ctx.fillRect(x + (cw * b) / 3 - 0.5, y, 1, ch);
    }
  return toTexture(cv.c, true, false);
}

/* ───────────────────────── Tranche du socle de régolithe ───────────────────────── */

/**
 * Coupe de terrain (u = tour du disque, v = 0 au pied, 1 à la surface) : strates grises,
 * liseré de surface plus clair. `ice` : lentille de glace bleutée (u0 → u1) au fond, sous un cratère.
 */
export function strataTexture(seed = 3, ice?: { u0: number; u1: number }): THREE.CanvasTexture | null {
  const W = 1024;
  const H = 128;
  const cv = canvas2d(W, H);
  if (!cv) return null;
  const { ctx } = cv;
  const nz = makeNoise(seed, 64);
  const img = ctx.createImageData(W, H);
  const deep = hexRgb("#6f6c67");
  const mid = hexRgb("#8d8983");
  const top = hexRgb("#aaa69e");
  const iceC = hexRgb("#cfe0ea");
  for (let y = 0; y < H; y++) {
    const v = 1 - y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const wob = (nz.fbm(u * 32, v * 2, 3) - 0.5) * 0.12;
      const vv = v + wob;
      const band = 0.5 + 0.5 * Math.sin(vv * 23 + nz.n(u * 16, 3) * 2);
      let c = mixRgb(deep, mid, smoothstep(0.05, 0.75, vv));
      c = mixRgb(c, top, smoothstep(0.84, 0.95, vv));
      const k = 0.9 + 0.12 * band + (nz.n(u * 256, v * 24) - 0.5) * 0.14;
      c = [c[0] * k, c[1] * k, c[2] * k];
      if (ice && u > ice.u0 && u < ice.u1) {
        const t = Math.sin(((u - ice.u0) / (ice.u1 - ice.u0)) * Math.PI);
        const lens = smoothstep(0.42 * t, 0.42 * t - 0.12, Math.abs(vv - 0.22) * 2.2);
        c = mixRgb(c, iceC, lens * 0.75);
      }
      const i = (y * W + x) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(cv.c, true, false, 4);
}

/* ───────────────────────── Terre ───────────────────────── */

/** Terre de maquette en équirectangulaire : océan indigo, nuages et calottes blanches (raccord sans couture). */
export function earthTexture(seed = 5): THREE.CanvasTexture | null {
  const W = 512;
  const H = 256;
  const cv = canvas2d(W, H);
  if (!cv) return null;
  const nz = makeNoise(seed, 64);
  const img = cv.ctx.createImageData(W, H);
  const deep = hexRgb("#1f2353");
  const sea = hexRgb("#3f4a9c");
  const shelf = hexRgb("#5b6bb5");
  const cloud = hexRgb("#f6f3ec");
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI;
    const al = Math.abs(lat);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // bruit périodique en u : 16 cellules par tour (64 est un multiple)
      const s = nz.fbm(u * 16, (y / H) * 8, 4);
      let c = mixRgb(deep, sea, smoothstep(0.3, 0.7, s));
      c = mixRgb(c, shelf, smoothstep(0.66, 0.78, s) * 0.6);
      // bandes de nuages tourbillonnaires, plus fréquentes aux latitudes moyennes
      const swirl = nz.fbm(u * 32 + 7.3 + Math.sin(lat * 3) * 1.5, (y / H) * 16 + 2.1, 4);
      const band = 0.55 + 0.45 * Math.cos(lat * 4.2);
      const cl = smoothstep(0.52, 0.66, swirl * (0.75 + 0.35 * band));
      c = mixRgb(c, cloud, cl * 0.92);
      // calottes polaires
      c = mixRgb(c, cloud, smoothstep(1.13, 1.25, al + (nz.n(u * 32, 1) - 0.5) * 0.12));
      const i = (y * W + x) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  cv.ctx.putImageData(img, 0, 0);
  return toTexture(cv.c, true, false, 4);
}

/* ───────────────────────── Sol lunaire « cuit » ───────────────────────── */

export interface GroundBake {
  /** Rayon du disque (m) ; la texture couvre le carré [-R, R]². */
  R: number;
  /** Côté de la carte de couleur (px). */
  size: number;
  /** Côté de la carte de normales (px). */
  nsize: number;
  /** Couleur (0–255) au point (x, z). */
  color: (x: number, z: number) => RGB;
  /** Relief FIN (m) au point (x, z) — le grand relief est déjà dans la géométrie. */
  detail: (x: number, z: number) => number;
  /** Force du relief fin dans la carte de normales. */
  strength?: number;
  /** Dessins vectoriels par-dessus la couleur (traces, liserés…) ; `px` convertit des mètres en pixels. */
  decorate?: (ctx: CanvasRenderingContext2D, px: (x: number, z: number) => [number, number], k: number) => void;
}

/**
 * Cuit le sol : UV planaires (u = 0,5 + x / 2R ; v = 0,5 − z / 2R) — la ligne 0 du canvas est le fond (z = −R).
 */
export function bakeGround(o: GroundBake): { map: THREE.CanvasTexture | null; normalMap: THREE.CanvasTexture | null } {
  const col = canvas2d(o.size, o.size);
  if (!col) return { map: null, normalMap: null };
  const img = col.ctx.createImageData(o.size, o.size);
  const step = (2 * o.R) / o.size;
  for (let py = 0; py < o.size; py++) {
    const z = -o.R + (py + 0.5) * step;
    for (let px = 0; px < o.size; px++) {
      const x = -o.R + (px + 0.5) * step;
      const c = o.color(x, z);
      const i = (py * o.size + px) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  col.ctx.putImageData(img, 0, 0);
  if (o.decorate) {
    const k = o.size / (2 * o.R);
    o.decorate(col.ctx, (x, z) => [(x + o.R) * k, (z + o.R) * k], k);
  }
  const N = o.nsize;
  const h = new Float32Array(N * N);
  const nstep = (2 * o.R) / N;
  for (let py = 0; py < N; py++) {
    const z = -o.R + (py + 0.5) * nstep;
    for (let px = 0; px < N; px++) h[py * N + px] = o.detail(-o.R + (px + 0.5) * nstep, z);
  }
  const nc = normalCanvas(h, N, N, nstep, o.strength ?? 1, false);
  return { map: toTexture(col.c, true, false), normalMap: nc ? toTexture(nc, false, false) : null };
}

/* ───────────────────────── Cratères ───────────────────────── */

export interface Crater {
  x: number;
  z: number;
  /** Rayon du bord (m). */
  r: number;
  /** Profondeur (m). */
  d: number;
}

/** Profil d'un cratère simple : cuvette parabolique + bourrelet de bord. */
export function craterHeight(c: Crater, x: number, z: number): number {
  const t = Math.hypot(x - c.x, z - c.z) / c.r;
  if (t > 2.2) return 0;
  const bowl = t < 1 ? -c.d * (1 - t * t) : 0;
  const rim = c.d * 0.32 * Math.exp(-(((t - 1) / 0.28) ** 2));
  return bowl + rim;
}

/** Semis de petits cratères (texture seulement). */
export function scatterCraters(seed: number, n: number, R: number, rMin: number, rMax: number, avoid: (x: number, z: number, r: number) => boolean): Crater[] {
  const rnd = mulberry32(seed);
  const out: Crater[] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const a = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * R * 0.97;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const r = rMin + (rMax - rMin) * rnd() ** 2.2;
    if (avoid(x, z, r)) continue;
    out.push({ x, z, r, d: r * (0.18 + rnd() * 0.12) });
  }
  return out;
}
