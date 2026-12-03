/**
 * Données de la reconstitution de la clé (produites par scripts/key/build_key_assets.py d'après public/images/cle.jpg).
 *
 * Repères :
 *  - la PHOTO est en pixels (origine en haut à gauche, y vers le bas) ;
 *  - le MODÈLE est en millimètres : X vers la droite, Y vers le haut (Y = 0 : la table / le dessus du socle),
 *    Z vers le spectateur. La photo est une projection quasi orthographique prise à l'élévation β (sin β = yScale) :
 *        x_photo = X / mmParPx          y_photo = (yScale · Z − cos β · Y) / mmParPx
 *    Les silhouettes mesurées sont celles des FACES SUPÉRIEURES (la paroi sombre est recréée par l'extrusion).
 */
import silhouetteJson from "../../../../public/key/silhouette.json";

export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

export interface RingPose3D {
  center: [number, number, number];
  u: [number, number, number];
  v: [number, number, number];
  n: [number, number, number];
  radius: number;
  wire: number;
  senseFlipped: boolean;
  gapAngle: number;
}

export interface Silhouette {
  perspective: { yScale: number; elevationDeg: number };
  scale: { keyLengthMm: number; mmPerPx: number };
  key: {
    thicknessMm: number;
    outer: number[][];
    holes: number[][][];
    grooves: number[][][];
    head: { center: [number, number]; radius: number };
    axis: { tip: [number, number]; angleDeg: number; dir: [number, number] };
    bbox: [number, number, number, number];
  };
  tag: { thicknessMm: number; outer: number[][]; holes: number[][][]; bbox: [number, number, number, number] };
  ring: { center: [number, number]; rx: number; ry: number; rotationDeg: number; wireDiameterPx: number; bandPx: number };
  ring3d: RingPose3D;
  textures: {
    brass: { crop: Crop; scale: number; size: [number, number] };
    ivory: { crop: Crop; scale: number; size: [number, number] };
    linen: { size: [number, number]; pitchMm: number };
  };
  focus: {
    laiton: { x: number; y: number; width: number; height: number };
    ivoire: { x: number; y: number; width: number; height: number };
  };
}

export const SIL = silhouetteJson as unknown as Silhouette;

/** Millimètres → mètres (1 unité de scène = 1 m). */
export const MM = 0.001;
export const MM_PER_PX = SIL.scale.mmPerPx;
export const FY = SIL.perspective.yScale;
export const COS_B = Math.sqrt(1 - FY * FY);
export const KEY_T = SIL.key.thicknessMm;
export const TAG_T = SIL.tag.thicknessMm;

/** Photo (px) → X (mm). */
export const planX = (x: number) => x * MM_PER_PX;
/** Photo (px) → Z (mm) d'un point situé à la hauteur `level` (mm) au-dessus de la table. */
export const planZ = (y: number, level: number) => (y * MM_PER_PX + COS_B * level) / FY;
/** Z (mm) → ordonnée photo (px) d'un point situé à la hauteur `level`. */
export const photoY = (z: number, level: number) => (FY * z - COS_B * level) / MM_PER_PX;

const bboxOf = (poly: number[][]) => {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [x, y] of poly) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
};

/**
 * Origine du modèle = centre de l'emprise au sol (clé + porte-clés), en mm dans le repère de la table.
 * L'objet entier est ainsi centré sur son socle.
 */
export const ORIGIN = (() => {
  const k = bboxOf(SIL.key.outer);
  const t = bboxOf(SIL.tag.outer);
  const xMin = planX(Math.min(k.x0, t.x0));
  const xMax = planX(Math.max(k.x1, t.x1));
  const zMin = Math.min(planZ(k.y0, KEY_T), planZ(t.y0, TAG_T));
  const zMax = Math.max(planZ(k.y1, KEY_T), planZ(t.y1, TAG_T));
  return { x: (xMin + xMax) / 2, z: (zMin + zMax) / 2 };
})();

/** Point de la photo → position du modèle (mm, origine au centre de l'emprise), à la hauteur `level`. */
export const photoToModel = (x: number, y: number, level: number): [number, number, number] => [
  planX(x) - ORIGIN.x,
  level,
  planZ(y, level) - ORIGIN.z,
];

/** Centre d'un polygone (moyenne des sommets), en px. */
export const centroid = (poly: number[][]): [number, number] => {
  let sx = 0,
    sy = 0;
  for (const [x, y] of poly) {
    sx += x;
    sy += y;
  }
  return [sx / poly.length, sy / poly.length];
};

export const KEY_HOLE_CENTER = centroid(SIL.key.holes[0]);
export const TAG_HOLE_CENTER = centroid(SIL.tag.holes[0]);
