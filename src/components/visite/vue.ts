/** Constantes et types légers partagés entre le panneau et la scène 3D (sans importer three). */
export const SLUG_CENTRALE = "centrale-nouakchott-2013";

/** Commandes de caméra exposées au DOM pour la maquette 3D. */
export interface VueApi {
  rotate: (degres: number) => void;
  zoom: (facteur: number) => void;
  reset: () => void;
}
