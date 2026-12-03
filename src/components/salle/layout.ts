/**
 * Mise en espace de la salle « Pièce 360° » : le visiteur se tient au centre d'une rotonde, les pièces sont posées
 * sur leurs socles EN ANNEAU autour de lui, face à lui, dans l'ordre chronologique.
 *
 * Repère : le visiteur est en (0, EYE_Y, 0) ; l'avant est −Z ; la porte de sortie est derrière lui (+Z).
 * Un angle `theta` se compte depuis l'avant, positif vers la droite (+X). Unités = mètres de scène.
 *
 * L'anneau commence juste après la porte (la première pièce est à la gauche de la porte) et se referme juste avant
 * elle : on entre, on tourne la tête vers 2006, puis on suit le temps jusqu'à 2046 en faisant le tour de la salle.
 *  - pas angulaire = min(40°, 340° / n) : 8 pièces à 40°, 16 pièces à ≈ 21° ;
 *  - quand le pas est serré (voisins à moins de 1,7 m), les pièces alternent entre deux rayons (échiquier) ;
 *  - les rayons, hauteurs de socle et cadrages s'adaptent à chaque pièce (échelle crédible).
 */
import type { ExhibitMeta } from "@/components/exhibits/types";

/** Hauteur d'yeux du visiteur. */
export const EYE_Y = 1.55;
/** Pas angulaire maximal entre deux pièces voisines. */
export const ARC_STEP = (40 * Math.PI) / 180;
/** Secteur que l'anneau peut occuper au plus (le reste, autour de la porte, reste libre). */
export const RING_SPAN = (340 * Math.PI) / 180;
/** Rayon d'implantation des socles ordinaires, et décalage du second rayon quand les pièces alternent. */
export const ARC_R = 3.15;
export const STAGGER_R = 0.75;
/** En dessous de cette distance entre deux voisines (m), les pièces alternent entre deux rayons. */
const STAGGER_BELOW = 1.72;
/** Rayon des vitrines : les très petits objets sont avancés vers le visiteur. */
export const VITRINE_R = 1.72;
/** Rotonde : nombre de travées et distance du visiteur au nu intérieur du mur. */
export const BAYS = 18;
export const WALL_APOTHEM = 6.2;
/** Champ de vision vertical de base (degrés). */
export const BASE_FOV = 52;

/** Limites du regard (depuis l'horizontale) : on peut baisser les yeux vers les socles et lever un peu la tête. */
export const LOOK_DOWN = 0.5;
export const LOOK_UP = 0.26;

export interface SlotLayout {
  index: number;
  slug: string;
  display: ExhibitMeta["display"];
  /** Angle depuis l'avant (−Z), positif vers +X, dans ]−π, π]. */
  theta: number;
  /** Distance au visiteur. */
  r: number;
  x: number;
  z: number;
  /** Rotation du socle pour faire face au visiteur. */
  rotY: number;
  /** Rotation de l'objet sur son socle (vue de trois quarts). */
  yaw: number;
  plinthH: number;
  plinthR: number;
  round: boolean;
  objH: number;
  objR: number;
  /** Hauteur (depuis le dessus du socle) à laquelle flotte une pièce suspendue. */
  hangY: number;
  /** Vitrine : dimensions intérieures du verre. */
  glass: { w: number; d: number; h: number } | null;
  /** Centre visuel de l'ensemble socle + objet (y monde) et inclinaison du regard pour le viser. */
  focusY: number;
  aimPitch: number;
  /** Sommet de l'ensemble (y monde) et hauteur d'ancrage de l'étiquette. */
  topY: number;
  labelY: number;
  /** Facteur de champ quand on regarde la pièce (1 = pas de zoom ; < 1 = on s'approche des petits objets). */
  zoomK: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Ramène un angle dans ]−π, π]. */
export const wrapPi = (a: number) => {
  let v = a % (2 * Math.PI);
  if (v > Math.PI) v -= 2 * Math.PI;
  if (v <= -Math.PI) v += 2 * Math.PI;
  return v;
};

/** Hauteur de socle selon la taille réelle de l'objet : plus c'est petit, plus on le monte vers les yeux. */
function plinthHeightFor(meta: ExhibitMeta): number {
  if (meta.display === "vitrine") return 1.06;
  if (meta.display === "hanging") return 0.16;
  // un relief générique est un dessin, pas un objet à l'échelle : tous les socles ont la même hauteur (anneau régulier)
  if (meta.generic) return 0.9;
  const t = clamp((meta.realSizeCm - 25) / (140 - 25), 0, 1); // 0 = petit, 1 = grand
  return lerp(0.98, 0.76, t);
}

/** Pas angulaire de l'anneau pour `n` pièces. */
export const ringStep = (n: number) => (n <= 1 ? 0 : Math.min(ARC_STEP, RING_SPAN / n));

export function computeSlots(metas: ExhibitMeta[]): SlotLayout[] {
  const n = metas.length;
  const step = ringStep(n);
  const gap = 2 * Math.PI - Math.max(0, n - 1) * step; // secteur libre, centré sur la porte (θ = π)
  const stagger = n > 1 && 2 * ARC_R * Math.sin(step / 2) < STAGGER_BELOW;

  return metas.map((meta, index) => {
    const theta = wrapPi(Math.PI + gap / 2 + index * step);
    const display = meta.display;
    const vitrine = display === "vitrine";
    const hanging = display === "hanging";
    const outer = stagger && index % 2 === 1;
    const r = vitrine ? VITRINE_R : (hanging ? ARC_R + 0.12 : ARC_R) + (outer ? STAGGER_R : 0);
    const x = r * Math.sin(theta);
    const z = -r * Math.cos(theta);

    const plinthH = plinthHeightFor(meta);
    const objH = Math.max(meta.height, 0.01);
    const objR = Math.max(meta.radius, 0.04);

    let plinthR: number;
    let glass: SlotLayout["glass"] = null;
    if (vitrine) {
      const w = Math.max(0.26, objR * 2 + 0.1);
      glass = { w, d: Math.max(0.26, w * 0.86), h: Math.max(0.2, objH + 0.13) };
      plinthR = Math.max(0.27, w / 2 + 0.07);
    } else if (hanging) {
      plinthR = clamp(objR * 0.95 + 0.08, 0.5, 0.82);
    } else {
      plinthR = clamp(objR * 1.08 + 0.07, 0.32, 0.7);
    }

    const hangY = hanging ? 0.9 : 0;
    const top = vitrine && glass ? plinthH + glass.h : hanging ? plinthH + hangY + objH : plinthH + objH;

    // point visé : le regard cherche l'objet lui-même, un peu au-dessus du plateau du socle
    // (le dessus du socle et son anneau restent dans le bas du cadre, le fût et la plaque au-dessous)
    let focusY: number;
    if (vitrine && glass) focusY = plinthH + Math.max(0.1, glass.h * 0.42);
    else if (hanging) focusY = plinthH + hangY + objH * 0.5 - 0.06;
    else focusY = plinthH + clamp(0.17 + objH * 0.5, 0.2, 0.5);

    // ancrage de l'étiquette : juste au-dessus de l'objet (dans la vitrine pour les petites pièces)
    const labelY = vitrine && glass ? plinthH + objH + 0.07 : top + 0.07;

    // plus l'objet est petit, plus le regard « s'approche » (champ resserré) quand on le fixe ;
    // les pièces du second rayon, plus lointaines, demandent un champ plus ouvert pour le même cadrage
    let zoomK = vitrine
      ? clamp(0.27 + (meta.realSizeCm / 12) * 0.07, 0.27, 0.4)
      : hanging
        ? clamp(0.66 + objR * 0.5, 0.82, 0.97)
        : clamp(0.35 + 0.81 * Math.max(plinthR, objR * 1.05), 0.56, 1);
    if (meta.generic) zoomK *= 0.92; // un relief plat se lit mieux de plus près
    zoomK = clamp(zoomK * (r / ARC_R), 0.26, 1);

    return {
      index,
      slug: meta.slug,
      display,
      theta,
      r,
      x,
      z,
      rotY: -theta,
      yaw: meta.yaw ?? (vitrine ? 0 : -0.46),
      plinthH,
      plinthR,
      round: !vitrine,
      objH,
      objR,
      hangY,
      glass,
      focusY,
      aimPitch: Math.atan2(focusY - EYE_Y, r),
      topY: top,
      labelY,
      zoomK,
    };
  });
}
