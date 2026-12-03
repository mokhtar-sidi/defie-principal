/**
 * Utilitaires de textures procédurales (CanvasTexture) pour la salle Énergie.
 * Tout est exécuté côté client uniquement (dans useMemo / useAsset) : jamais au chargement du module.
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Noise {
  /** Bruit de valeur lissé, 0..1, périodique (256). */
  n2(x: number, y: number): number;
  /** Mouvement brownien fractionnaire, ≈ 0..1. */
  fbm(x: number, y: number, oct?: number, lac?: number, gain?: number): number;
}

export function makeNoise(seed = 7, size = 256): Noise {
  const r = rng(seed);
  const lat = new Float32Array(size * size);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  const mask = size - 1;
  const n2 = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let xf = x - xi;
    let yf = y - yi;
    xf = xf * xf * (3 - 2 * xf);
    yf = yf * yf * (3 - 2 * yf);
    const x0 = xi & mask;
    const x1 = (xi + 1) & mask;
    const y0 = yi & mask;
    const y1 = (yi + 1) & mask;
    const a = lat[y0 * size + x0];
    const b = lat[y0 * size + x1];
    const c = lat[y1 * size + x0];
    const d = lat[y1 * size + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (x: number, y: number, oct = 4, lac = 2, gain = 0.5) => {
    let amp = 0.5;
    let f = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += amp * n2(x * f + i * 17.3, y * f - i * 9.1);
      norm += amp;
      amp *= gain;
      f *= lac;
    }
    return sum / norm;
  };
  return { n2, fbm };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("Canvas 2D indisponible");
  return { c, g };
}

export interface TexOpts {
  /** true (défaut) = couleur sRGB ; false = donnée (bump, rugosité). */
  srgb?: boolean;
  /** Répétition (active RepeatWrapping). */
  repeat?: [number, number];
  aniso?: number;
}

export function toTexture(canvas: HTMLCanvasElement, o: TexOpts = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
  }
  t.anisotropy = o.aniso ?? 8;
  t.needsUpdate = true;
  return t;
}

/** Hex (#rrggbb) → [r, g, b] 0..255. */
export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/* ───────────── cycle de vie des ressources ───────────── */

function disposeDeep(v: unknown, seen: Set<unknown>) {
  if (!v || typeof v !== "object" || seen.has(v)) return;
  seen.add(v);
  const o = v as { dispose?: () => void; isTexture?: boolean; isMaterial?: boolean; isBufferGeometry?: boolean };
  if (o.isTexture || o.isMaterial || o.isBufferGeometry) {
    o.dispose?.();
    return;
  }
  if (Array.isArray(v)) {
    for (const x of v) disposeDeep(x, seen);
    return;
  }
  for (const k of Object.keys(v as object)) disposeDeep((v as Record<string, unknown>)[k], seen);
}

/**
 * Crée une fois (useMemo) un lot de géométries / matériaux / textures et les libère au démontage.
 * `make` ne s'exécute que côté client (le Canvas R3F n'est monté qu'en client).
 */
export function useAsset<T>(make: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const asset = useMemo(make, []);
  useEffect(() => () => disposeDeep(asset, new Set()), [asset]);
  return asset;
}
