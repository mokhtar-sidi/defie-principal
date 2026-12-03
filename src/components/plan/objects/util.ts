/**
 * Petits outils pour dessiner les objets-repères : barres entre deux points, anneaux orientés, cercles de traits.
 * Repère local d'une aile : x = u (vers l'extérieur), y = haut, z = v (latéral).
 */
import * as THREE from "three";
import type { Seg } from "./types";

export type V3 = readonly [number, number, number];

/** Barre cylindrique (rayon `r`, `rTop` au bout `b`) entre deux points. */
export function strut(a: V3, b: V3, r: number, seg = 8, rTop = r): THREE.BufferGeometry {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(rTop, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** Tore de rayon `R` et de section `r`, centré en `c`, dont l'axe suit `axis`. */
export function ringAround(c: V3, axis: V3, R: number, r: number, radial = 8, tubular = 28): THREE.BufferGeometry {
  const g = new THREE.TorusGeometry(R, r, radial, tubular);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...axis).normalize()));
  g.translate(c[0], c[1], c[2]);
  return g;
}

/** Cercle de traits (paires de points) dans un plan horizontal, centre (cx, y, cz). */
export function circleSegs(out: Seg[], cx: number, y: number, cz: number, r: number, n = 48, from = 0, to = Math.PI * 2, dashed = false) {
  const step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    if (dashed && i % 2) continue;
    const a0 = from + i * step;
    const a1 = from + (i + (dashed ? 0.6 : 1)) * step;
    out.push([cx + r * Math.cos(a0), y, cz + r * Math.sin(a0)], [cx + r * Math.cos(a1), y, cz + r * Math.sin(a1)]);
  }
}

/** Rectangle de traits dans un plan vertical (normale ±x) : v ∈ [v0, v1], y ∈ [y0, y1] à la position x. */
export function rectSegsX(out: Seg[], x: number, v0: number, v1: number, y0: number, y1: number) {
  out.push([x, y0, v0], [x, y0, v1], [x, y0, v1], [x, y1, v1], [x, y1, v1], [x, y1, v0], [x, y1, v0], [x, y0, v0]);
}
