/**
 * Géométrie de la GALERIE (monde intérieur de l'accueil), en mètres, repère Three.js (Y vers le haut).
 * La maquette extérieure, elle, vient de components/three/museumLayout.ts (source unique : aucune coordonnée en dur).
 *
 *   mur d'entrée (z = +6, porte verte)  ─────────  portrait sur le mur ouest (1re travée, pleine)
 *   colonnade d'arcs sur les deux côtés, vitrine de la clé au milieu
 *   mur du fond (z = −26) : trois ouvertures en arc — Énergie (porte verte), Santé, Communication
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
  /** Trois ouvertures du mur du fond. */
  farBay: 3.4,
  farOpenW: 2.3,
  farSpring: 3.0,
  /** Porte d'entrée. */
  doorW: 2.0,
  doorH: 3.0,
} as const;

/** Tirage du portrait : mur ouest, centre de la première travée. */
export const PORTRAIT = {
  x: -HALL.halfW,
  y: 1.55,
  z: HALL.zDoor - HALL.bay / 2,
} as const;

/** Vitrine de la clé, sur l'axe du hall. */
export const VITRINE = {
  x: 0,
  z: -13,
  plinthH: 1.0,
  plinthHalf: 0.45,
  glassH: 0.62,
  glassHalf: 0.37,
  /** Hauteur de la clé (dessus du socle). */
  keyY: 1.0,
  /** Grossissement d'exposition de la clé (7 cm réels : on la montre plus grande pour la lire de loin). */
  keyScale: 3.4,
} as const;

/** Centres des trois ouvertures du fond, dans l'ordre Énergie, Santé, Communication (de gauche à droite). */
export const FAR_X = [-HALL.farBay, 0, HALL.farBay] as const;

export const COLORS_HALL = {
  night: "#0b0b0f",
  stone: "#c9b08a",
  stoneLight: "#dcc7a4",
  plaster: "#8a7556",
  floor: "#15141a",
} as const;
