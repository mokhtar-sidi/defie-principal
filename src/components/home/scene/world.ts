/**
 * Géométrie de la GALERIE (monde intérieur de l'accueil), en mètres, repère Three.js (Y vers le haut).
 * La maquette extérieure, elle, vient de components/three/museumLayout.ts (source unique : aucune coordonnée en dur).
 *
 *   mur d'entrée (z = +6, porte verte)
 *   colonnade d'arcs de chaque côté ; au milieu, sur l'axe, le socle du souvenir de 2046
 *   mur du fond (z = −26) : une arche par salle, éclairée à la teinte de la salle
 */
export const HALL = {
  /** Demi-largeur du hall (face intérieure des colonnades). */
  halfW: 5.1,
  /** Face intérieure du mur d'entrée. */
  zDoor: 6,
  /** Face intérieure du mur du fond. */
  zFar: -26,
  wallH: 7,
  /** Épaisseur des murs. */
  thick: 0.9,
  /** Module d'une travée de colonnade. */
  bay: 4,
  bayCount: 8,
  /** Ouverture d'une travée de colonnade (largeur, hauteur du départ d'arc). */
  openW: 2.7,
  spring: 3.4,
  /** Porte d'entrée. */
  doorW: 2.0,
  doorH: 3.0,
} as const;

/**
 * Arches du mur du fond : une par salle, réparties sur toute la largeur du hall (de gauche à droite, dans l'ordre des salles).
 * Le nombre vient des données (SALLES.length) : la scène ne suppose aucun nombre de salles.
 */
export function farLayout(n: number) {
  const count = Math.max(1, Math.round(n));
  const bay = (2 * HALL.halfW) / count;
  const openW = Math.min(2.0, bay - 0.65);
  const spring = 3.0;
  return {
    count,
    bay,
    openW,
    spring,
    /** Hauteur du sommet de l'arche. */
    top: spring + openW / 2,
    /** Abscisse du centre de chaque arche. */
    xs: Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * bay),
  };
}

/**
 * L'exposition : le socle du souvenir de 2046, sur l'axe du hall.
 * La pièce (modèle du registre des pièces exposées) est mise à l'échelle pour tenir dans le volume `objH × objR`
 * posé sur le socle : la caméra cadre toujours le même volume, quel que soit le modèle.
 */
export const EXPO = {
  x: 0,
  z: -11.5,
  plinthH: 1.0,
  plinthR: 0.5,
  /** Hauteur et rayon du volume d'exposition au-dessus du socle. */
  objH: 0.85,
  objR: 0.5,
} as const;

export const COLORS_HALL = {
  night: "#0b0b0f",
  stone: "#c9b08a",
  stoneLight: "#dcc7a4",
  plaster: "#8a7556",
  floor: "#15141a",
} as const;
