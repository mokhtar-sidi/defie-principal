"use client";

/**
 * Ombre de contact « peinte » sous la clé : une image translucide dessinée d'après les contours à plat
 * (aucun rendu supplémentaire). Une version recto, une version verso (symétrique par rapport au plan Z = 0).
 */
import * as THREE from "three";
import type { KeyParts } from "./geometry";

export interface ShadowDecal {
  recto: THREE.CanvasTexture;
  verso: THREE.CanvasTexture;
  /** Dimensions et centre du rectangle couvert (m, repère du modèle). */
  width: number;
  depth: number;
  cx: number;
  cz: number;
  dispose: () => void;
}

const PX_PER_M = 7200; // 7,2 px par mm
const MARGIN = 0.012;

export function makeShadowDecal(parts: KeyParts): ShadowDecal {
  const { key, tag, ring } = parts.footprint;
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const poly of [key, tag, ring]) {
    for (const [x, z] of poly) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
  }
  // rectangle symétrique en Z pour que le verso se dessine à la même place
  const zMax = Math.max(Math.abs(z0), Math.abs(z1)) + MARGIN;
  const xHalf = Math.max(Math.abs(x0), Math.abs(x1)) + MARGIN;
  const width = xHalf * 2;
  const depth = zMax * 2;
  const W = Math.round(width * PX_PER_M);
  const H = Math.round(depth * PX_PER_M);

  const draw = (mirror: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(canvas);
    const toPx = (x: number, z: number): [number, number] => [(x + xHalf) * PX_PER_M, ((mirror ? -z : z) + zMax) * PX_PER_M];
    const OFF = W + 200;
    const paint = (poly: [number, number][], blur: number, alpha: number) => {
      ctx.save();
      ctx.shadowColor = `rgba(0,0,0,${alpha})`;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetX = OFF;
      ctx.fillStyle = "#000";
      ctx.beginPath();
      poly.forEach(([x, z], i) => {
        const [px, py] = toPx(x, z);
        if (i === 0) ctx.moveTo(px - OFF, py);
        else ctx.lineTo(px - OFF, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    // plaques : contact serré + pénombre large
    for (const poly of [key, tag]) {
      paint(poly, 40, 0.5);
      paint(poly, 14, 0.7);
      paint(poly, 5, 0.8);
    }
    // anneau : points le long de la ligne médiane, plus flous et plus pâles quand le fil est haut
    const pts = parts.ringRecto;
    for (let i = 0; i < pts.length; i += 3 * 10) {
      const h = pts[i + 1] / 0.001; // mm
      const [px, py] = toPx(pts[i], pts[i + 2]);
      const a = Math.max(0, 0.7 * Math.exp(-h / 5.5));
      if (a < 0.02) continue;
      ctx.save();
      ctx.shadowColor = `rgba(0,0,0,${a})`;
      ctx.shadowBlur = 6 + h * 1.6;
      ctx.shadowOffsetX = OFF;
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(px - OFF, py, 7 + h * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  const recto = draw(false);
  const verso = draw(true);
  return {
    recto,
    verso,
    width,
    depth,
    cx: 0,
    cz: 0,
    dispose: () => {
      recto.dispose();
      verso.dispose();
    },
  };
}
