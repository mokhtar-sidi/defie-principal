/**
 * Géométrie du vol, partagée par le JavaScript et les shaders (mêmes formules des deux côtés).
 *  - trajectoire : une courbe douce vers −Z, qui fait voir le paysage de biais ;
 *  - relief : dunes dans le désert, sol aplani là où la ville s'installe ;
 *  - texture du monde : une colonne par étape (désert, ville, vert, ruine), lue par les shaders.
 */
import * as THREE from "three";
import { PAS, mondeEn, type Etape } from "./monde";

/** Abscisse de la trajectoire en z (m). */
export const cheminX = (z: number) => 140 * Math.sin(z / 1900) + 35 * Math.sin(z / 640 + 1.3);

/** Même formule, côté shader. */
export const GLSL_CHEMIN = /* glsl */ `
float cheminX(float z) { return 140.0 * sin(z / 1900.0) + 35.0 * sin(z / 640.0 + 1.3); }
`;

/** Relief du sol (m) ; `desert` module l'amplitude des dunes. */
export const reliefSol = (x: number, z: number, desert: number) =>
  desert * (7 * Math.sin(x * 0.009 + z * 0.0035) * Math.sin(z * 0.006 - x * 0.002) + 2.5 * Math.sin(x * 0.031 - z * 0.017));

export const GLSL_RELIEF = /* glsl */ `
float reliefSol(float x, float z, float desert) {
  return desert * (7.0 * sin(x * 0.009 + z * 0.0035) * sin(z * 0.006 - x * 0.002) + 2.5 * sin(x * 0.031 - z * 0.017));
}
`;

/** Progression en étapes (réel) à une position z. */
export const etapeEnZ = (z: number) => -z / PAS;

/**
 * Texture du monde : N colonnes (une par étape), 1 ligne. RGBA = (désert, ville, vert, ruine).
 * Les shaders la lisent en u = (étape + 0,5) / N, filtrage linéaire : transitions continues.
 */
export function textureMonde(etapes: Etape[]): { tex: THREE.DataTexture; n: number } {
  const n = etapes.length;
  const d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const m = mondeEn(etapes, i);
    d.set([m.desert, m.ville, m.vert, m.ruine], i * 4);
  }
  const tex = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, n };
}

export const GLSL_MONDE = /* glsl */ `
uniform sampler2D uMonde;
uniform float uNbEtapes;
uniform float uPas;
vec4 mondeEn(float z) {
  float s = clamp(-z / uPas, 0.0, uNbEtapes - 1.0);
  return texture2D(uMonde, vec2((s + 0.5) / uNbEtapes, 0.5));
}
`;

/** Générateur pseudo-aléatoire déterministe (même monde à chaque visite). */
export function aleatoire(graine: number) {
  let s = graine >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
