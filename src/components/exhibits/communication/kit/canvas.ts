/**
 * Outils de textures procédurales (CanvasTexture). À n'appeler que côté client, dans un useMemo :
 * `canUseDOM()` protège le rendu serveur (les textures valent alors `null`).
 */
import * as THREE from "three";

export const canUseDOM = () => typeof document !== "undefined";

export function newCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  return c;
}

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponible");
  return ctx;
}

export interface TexOpts {
  /** Texture de couleur (sRGB). Sinon : données (normales, rugosité…). */
  srgb?: boolean;
  /** Répétition (pavage). */
  wrap?: boolean;
  repeat?: [number, number];
  offset?: [number, number];
  aniso?: number;
}

export function toTexture(c: HTMLCanvasElement, o: TexOpts = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (o.wrap) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  if (o.repeat) t.repeat.set(o.repeat[0], o.repeat[1]);
  if (o.offset) t.offset.set(o.offset[0], o.offset[1]);
  t.anisotropy = o.aniso ?? 8;
  t.needsUpdate = true;
  return t;
}

/** Remplit le canvas pixel par pixel. `o` = [r,g,b,a] à écrire (0..255), réutilisé pour éviter les allocations. */
export function paintPixels(c: HTMLCanvasElement, fn: (x: number, y: number, o: number[]) => void): void {
  const ctx = ctx2d(c);
  const w = c.width;
  const h = c.height;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const o = [0, 0, 0, 255];
  let i = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      o[3] = 255;
      fn(x, y, o);
      d[i++] = o[0];
      d[i++] = o[1];
      d[i++] = o[2];
      d[i++] = o[3];
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Canal rouge d'un canvas lu comme carte de hauteurs 0..1. */
export function heightsOf(c: HTMLCanvasElement): Float32Array {
  const ctx = ctx2d(c);
  const { width: w, height: h } = c;
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255;
  return out;
}

/** Flou de boîte séparable (rayon entier), `tile` : bords bouclés. */
export function blurField(src: Float32Array, w: number, h: number, radius: number, tile = true): Float32Array {
  if (radius < 1) return src;
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const n = radius * 2 + 1;
  const wrap = (i: number, m: number) => (tile ? ((i % m) + m) % m : Math.min(m - 1, Math.max(0, i)));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -radius; k <= radius; k++) s += src[y * w + wrap(x + k, w)];
      tmp[y * w + x] = s / n;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let k = -radius; k <= radius; k++) s += tmp[wrap(y + k, h) * w + x];
      out[y * w + x] = s / n;
    }
  }
  return out;
}

/** Hauteurs (0..1) → carte de normales (convention OpenGL : Y vers le haut de l'image). */
export function normalMapFromHeights(hm: Float32Array, w: number, h: number, strength: number, tile = true): HTMLCanvasElement {
  const c = newCanvas(w, h);
  const ctx = ctx2d(c);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const xw = (x: number) => (tile ? (x + w) % w : Math.min(w - 1, Math.max(0, x)));
  const yw = (y: number) => (tile ? (y + h) % h : Math.min(h - 1, Math.max(0, y)));
  let i = 0;
  for (let y = 0; y < h; y++) {
    const yu = yw(y - 1);
    const yd = yw(y + 1);
    for (let x = 0; x < w; x++) {
      const dx = (hm[y * w + xw(x + 1)] - hm[y * w + xw(x - 1)]) * 0.5 * strength;
      const dy = (hm[yd * w + x] - hm[yu * w + x]) * 0.5 * strength;
      const nx = -dx;
      const ny = dy;
      const inv = 1 / Math.hypot(nx, ny, 1);
      d[i++] = (nx * inv * 0.5 + 0.5) * 255;
      d[i++] = (ny * inv * 0.5 + 0.5) * 255;
      d[i++] = (inv * 0.5 + 0.5) * 255;
      d[i++] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Hauteurs 0..1 → canvas en niveaux de gris (bumpMap / roughnessMap / alphaMap). */
export function grayCanvas(hm: Float32Array, w: number, h: number): HTMLCanvasElement {
  const c = newCanvas(w, h);
  const ctx = ctx2d(c);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0, j = 0; i < hm.length; i++) {
    const v = hm[i] * 255;
    d[j++] = v;
    d[j++] = v;
    d[j++] = v;
    d[j++] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Libère proprement une liste de ressources GPU (textures, géométries, matériaux). */
export type Disposable = { dispose: () => void } | null | undefined;
export const disposeAll = (list: Disposable[]) => {
  for (const d of list) d?.dispose();
};
