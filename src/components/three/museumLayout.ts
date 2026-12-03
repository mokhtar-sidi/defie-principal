/**
 * Disposition de la maquette du musée — SOURCE UNIQUE pour toutes les scènes (accueil, plan, salle, visite).
 * Unités : mètres, repère Three.js (Y vers le haut).
 *
 * Plan en croix à 45° (version riche de MuseumBuilding, agent « plan ») : hall circulaire à coupole au centre, quatre ailes
 * sur les diagonales, porche d'entrée vers +Z (face au visiteur, porte verte) dans le creux entre les deux ailes avant.
 * Sens de visite (horaire vu du dessus, en partant de l'avant gauche) : Numérique et IA (avant gauche, 135°), Espace et univers
 * (arrière gauche, 225°), Santé et vivant (arrière droite, 315°), Énergie et planète (avant droite, 45°).
 *
 * Les scènes lisent ces valeurs au lieu de coder des coordonnées en dur : si la géométrie change,
 * on met à jour CE fichier, jamais les noms exportés.
 */
import type { SalleSlug } from "@/data/collection";

/** Un lieu de la maquette : les ailes, le hall et l'entrée (porte verte). */
export type LieuSlug = SalleSlug | "hall" | "entree";

export type Vec3 = [number, number, number];

/** Pose de caméra : position, point visé, champ de vision vertical (degrés). */
export interface CameraPose {
  position: Vec3;
  cible: Vec3;
  fov: number;
}

/** Dimensions de la maquette (m). */
export const DIM = {
  /** Rayon extérieur du hall circulaire. */
  hallR: 8,
  hallH: 4,
  /** Longueur d'une aile au-delà du mur du hall. */
  wingL: 6.2,
  /** Largeur extérieure d'une aile (le porche de 5 m tient dans le creux entre les deux ailes avant). */
  wingW: 6.4,
  wingH: 3.2,
  porchW: 5,
  porchD: 2.8,
  porchH: 3.2,
  /** Distance du centre du hall à l'objet-repère de chaque aile. */
  landmarkX: 11.1,
  /** Rayon du socle rond de la maquette (porte ailes, porche, arbres) : à cadrer en entier. */
  baseR: 18.6,
} as const;

/** Couleurs de la maquette au trait (sol clair, arêtes encre, porte verte patinée, laiton). */
export const MAQUETTE = {
  sol: "#ece5d4",
  face: "#f4efe2",
  arete: "#14141b",
  porte: "#41725f",
  laiton: "#c79d48",
  auvent: "#2a2b5c",
  panneau: "#2a2b5c",
} as const;

export interface Lieu {
  slug: LieuSlug;
  /** Intitulé court d'étiquette (affiché en capitales par la feuille de style). */
  label: string;
  /** Centre du volume (pour viser, éclairer, ancrer). */
  centre: Vec3;
  /** Point d'ancrage de l'étiquette (au-dessus du toit). */
  ancre: Vec3;
  /** Décalage écran (px) du bloc d'étiquette par rapport à l'ancre ; un trait de rappel les relie. */
  decalage: [number, number];
}

/** Angle de l'axe de chaque aile dans le plan (x, z) : direction (cos θ, sin θ). Croix à 45°, l'entrée (+Z, 90°) dans un creux. */
export const ANGLE_AILE: Record<SalleSlug, number> = {
  numerique: (3 * Math.PI) / 4,
  espace: (5 * Math.PI) / 4,
  sante: (7 * Math.PI) / 4,
  energie: Math.PI / 4,
};

/** Point (x, y, z) à la distance u du centre le long de l'axe d'une aile, décalé latéralement de v. */
export function surAile(slug: SalleSlug, u: number, y = 0, v = 0): Vec3 {
  const th = ANGLE_AILE[slug];
  return [u * Math.cos(th) - v * Math.sin(th), y, u * Math.sin(th) + v * Math.cos(th)];
}

const { landmarkX: LM, hallR, porchD } = DIM;

export const LIEUX: Record<LieuSlug, Lieu> = {
  numerique: { slug: "numerique", label: "Numérique et IA", centre: surAile("numerique", LM, 1.7), ancre: surAile("numerique", LM, 5.9), decalage: [-96, -24] },
  espace: { slug: "espace", label: "Espace et univers", centre: surAile("espace", LM, 1.7), ancre: surAile("espace", LM, 6.9), decalage: [-96, -34] },
  sante: { slug: "sante", label: "Santé et vivant", centre: surAile("sante", LM, 1.7), ancre: surAile("sante", LM, 6.1), decalage: [96, -34] },
  energie: { slug: "energie", label: "Énergie et planète", centre: surAile("energie", LM, 1.7), ancre: surAile("energie", LM, 5.8), decalage: [96, -24] },
  hall: { slug: "hall", label: "Hall", centre: [0, 2.2, 0], ancre: [0, 7.6, 0], decalage: [-70, -62] },
  entree: { slug: "entree", label: "Entrée", centre: [0, 1.6, hallR + porchD - 0.6], ancre: [0, 4.3, hallR + porchD + 1.0], decalage: [-110, 28] },
};

/** Ordre de lecture des lieux (listes, labels). */
export const ORDRE_LIEUX: LieuSlug[] = ["entree", "hall", "numerique", "espace", "sante", "energie"];

/** Pose qui regarde une aile en biais depuis le côté du hall, en surplomb. */
function poseAile(slug: SalleSlug): CameraPose {
  const [px, , pz] = surAile(slug, 6, 0, -9.6);
  return { position: [px, 9.4, pz], cible: surAile(slug, LM + 0.3, 1.3), fov: 40 };
}

/**
 * Poses de caméra nommées. `hero` : vue d'ensemble de l'accueil ; `ensemble` : plan du musée ;
 * `entree` : face à la porte verte ; `hall` : le hall (le cadran 2006 → 2046) ; une pose par aile.
 */
export const POSES: Record<"hero" | "ensemble" | "entree" | "hall" | SalleSlug, CameraPose> = {
  hero: { position: [15, 12.2, 27], cible: [0, 1.2, 0], fov: 36 },
  ensemble: { position: [18.5, 35, 33], cible: [0, 0.6, 1.0], fov: 38 },
  entree: { position: [4.2, 2.8, 21.8], cible: [0, 1.8, 10.8], fov: 40 },
  hall: { position: [6, 8.8, 17.5], cible: [0, 1.0, 0], fov: 40 },
  numerique: poseAile("numerique"),
  espace: poseAile("espace"),
  sante: poseAile("sante"),
  energie: poseAile("energie"),
};

/** Bornes des OrbitControls en vue d'ensemble (angle polaire en radians, distance en mètres). */
export const LIMITES_ORBITE = { minPolar: 0.62, maxPolar: 1.2, minDistance: 14, maxDistance: 70 } as const;

/**
 * Éloigne la caméra quand l'écran est étroit (portrait) pour garder la maquette entière dans le cadre.
 *   const pose = fitPoseToAspect(POSES.hero, size.width / size.height);
 */
export function fitPoseToAspect(pose: CameraPose, aspect: number): CameraPose {
  const k = Math.min(2.6, Math.max(1, 1.45 / Math.max(0.2, aspect)));
  if (k === 1) return pose;
  const [px, py, pz] = pose.position;
  const [cx, cy, cz] = pose.cible;
  return { ...pose, position: [cx + (px - cx) * k, cy + (py - cy) * k, cz + (pz - cz) * k] };
}
