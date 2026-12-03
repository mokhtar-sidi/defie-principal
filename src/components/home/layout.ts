import { FOCUS_GARDIENNE, IMAGES } from "@/data/story";

/**
 * Mise en page commune au DOM (grille, affiche), à la couche de texte et à la scène 3D.
 * Le tirage encadré a les MÊMES proportions partout (carte d'ouverture, tirage accroché dans la galerie,
 * mode léger) : aucun « saut » entre le DOM et la 3D.
 */

/** Seuil mobile (CSS, scène et recadrage). */
export const MOBILE_MAX = 760;

/** Hauteur du tirage, en mètres de scène (1 unité = 1 m). */
export const PRINT_H = 1.35;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface Framing {
  /** Rapport l/h de la fenêtre photo (passe-partout). */
  aspect: number;
  /** Fraction de la largeur de l'image visible (1 = image entière). */
  cropW: number;
  /** Début de la fenêtre dans l'image (0..1). */
  cropX0: number;
  printW: number;
  printH: number;
  /** Largeur du passe-partout (m). */
  mat: number;
  /** Largeur du cadre de laiton (m). */
  bar: number;
  frameW: number;
  frameH: number;
  /** object-position horizontal (%) équivalent au recadrage, pour les <img>. */
  objectPosX: number;
}

/**
 * Cadrage du tirage. Ordinateur : l'image entière (16:9). Mobile : fenêtre quasi carrée centrée sur
 * `recadrageX`, qui garde visage (x≈65 %), main (80 %) et serrure (85,5 %) — voir FOCUS_GARDIENNE.
 */
export function framing(mobile: boolean): Framing {
  const imgRatio = IMAGES.gardienne.width / IMAGES.gardienne.height;
  const aspect = mobile ? 0.92 : imgRatio;
  const cropW = Math.min(1, aspect / imgRatio);
  const cropX0 = clamp(FOCUS_GARDIENNE.recadrageX - cropW / 2, 0, 1 - cropW);
  const mat = mobile ? 0.11 : 0.16;
  const bar = mobile ? 0.05 : 0.065;
  const printW = PRINT_H * aspect;
  const margin = mat + bar;
  return {
    aspect,
    cropW,
    cropX0,
    printW,
    printH: PRINT_H,
    mat,
    bar,
    frameW: printW + 2 * margin,
    frameH: PRINT_H + 2 * margin,
    objectPosX: cropW >= 1 ? 50 : (cropX0 / (1 - cropW)) * 100,
  };
}

/** Variables CSS du cadre (ordinateur « d » / mobile « m »), lues par FramedPhoto.module.css. */
export function frameCssVars(): Record<string, string> {
  const d = framing(false);
  const m = framing(true);
  return {
    "--fa-d": String(d.frameW / d.frameH),
    "--mat-d": String(d.mat / d.frameW),
    "--bar-d": String(d.bar / d.frameW),
    "--op-d": `${d.objectPosX}%`,
    "--pa-d": String(d.aspect),
    "--fa-m": String(m.frameW / m.frameH),
    "--mat-m": String(m.mat / m.frameW),
    "--bar-m": String(m.bar / m.frameW),
    "--op-m": `${m.objectPosX}%`,
    "--pa-m": String(m.aspect),
  };
}

/** Fente d'art : zone de l'écran (fractions de la scène épinglée) où la caméra cadre son sujet. */
export interface ArtSlot {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/**
 * Mesures DOM → scène 3D (ref mutable, aucune re-render). `version` change à chaque mesure.
 *  - model : fente de la maquette extérieure (état Intro)
 *  - full  : fente de la galerie (chapitres intérieurs)
 */
export interface SceneLayout {
  mobile: boolean;
  model: ArtSlot;
  full: ArtSlot;
  version: number;
}

export const DEFAULT_LAYOUT: SceneLayout = {
  mobile: false,
  model: { cx: 0.74, cy: 0.34, w: 0.5, h: 0.56 },
  full: { cx: 0.7, cy: 0.52, w: 0.54, h: 0.78 },
  version: 0,
};
