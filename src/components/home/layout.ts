/**
 * Mise en page commune au DOM (grille de l'accueil) et à la scène 3D.
 * Le DOM mesure des « fentes d'art » ; la caméra y cadre son sujet (maquette à l'ouverture, galerie ensuite) :
 * la 3D ne passe donc jamais sous le texte.
 */

/** Seuil mobile (CSS et scène). */
export const MOBILE_MAX = 760;

/** Fente d'art : zone de l'écran (fractions de la scène épinglée) où la caméra cadre son sujet. */
export interface ArtSlot {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

/**
 * Mesures DOM → scène 3D (ref mutable, aucune re-render). `version` change à chaque mesure.
 *  - model : fente de la maquette extérieure (ouverture)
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
  model: { cx: 0.7, cy: 0.52, w: 0.54, h: 0.78 },
  full: { cx: 0.7, cy: 0.52, w: 0.54, h: 0.78 },
  version: 0,
};
