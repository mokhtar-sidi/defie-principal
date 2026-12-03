/**
 * Disposition de la maquette du musée — SOURCE UNIQUE pour toutes les scènes (accueil, plan, salle, visite).
 * Unités : mètres, repère Three.js (Y vers le haut).
 *
 * Plan en trèfle (version riche de MuseumBuilding, agent « plan ») : hall circulaire au centre, trois ailes à 120°,
 * porche d'entrée vers +Z (face au visiteur, porte verte). Aile Énergie dans l'axe de l'entrée (fond, −Z),
 * aile Santé à l'avant gauche (−X, +Z), aile Communication à l'avant droite (+X, +Z).
 *
 * Les scènes lisent ces valeurs au lieu de coder des coordonnées en dur : si la géométrie change,
 * on met à jour CE fichier, jamais les noms exportés.
 */
import type { SalleSlug } from "@/data/collection";

/** Un lieu de la maquette : les trois ailes, le hall et l'entrée (porte verte). */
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
  hallR: 5.4,
  hallH: 3.6,
  /** Longueur d'une aile au-delà du mur du hall. */
  wingL: 6,
  /** Largeur extérieure d'une aile. */
  wingW: 7.2,
  wingH: 3,
  porchW: 5,
  porchD: 2.8,
  porchH: 3.2,
  /** Distance du centre du hall à l'objet-repère de chaque aile. */
  landmarkX: 8.4,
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

/** Angle de l'axe de chaque aile dans le plan (x, z) : direction (cos θ, sin θ). */
export const ANGLE_AILE: Record<SalleSlug, number> = {
  energie: -Math.PI / 2,
  sante: (5 * Math.PI) / 6,
  communication: Math.PI / 6,
};

/** Point (x, y, z) à la distance u du centre le long de l'axe d'une aile, décalé latéralement de v. */
export function surAile(slug: SalleSlug, u: number, y = 0, v = 0): Vec3 {
  const th = ANGLE_AILE[slug];
  return [u * Math.cos(th) - v * Math.sin(th), y, u * Math.sin(th) + v * Math.cos(th)];
}

const { landmarkX: LM, hallR, porchD } = DIM;

export const LIEUX: Record<LieuSlug, Lieu> = {
  energie: { slug: "energie", label: "Salle Énergie", centre: surAile("energie", LM, 1.7), ancre: surAile("energie", LM, 5.5), decalage: [64, -58] },
  sante: { slug: "sante", label: "Salle Santé", centre: surAile("sante", LM, 1.7), ancre: surAile("sante", LM, 5.9), decalage: [-64, -58] },
  communication: { slug: "communication", label: "Salle Communication", centre: surAile("communication", LM, 1.7), ancre: surAile("communication", LM, 5.9), decalage: [104, -26] },
  hall: { slug: "hall", label: "Hall", centre: [0, 2.2, 0], ancre: [0, 6.6, 0], decalage: [-92, -58] },
  entree: { slug: "entree", label: "Entrée", centre: [0, 1.6, hallR + porchD - 0.6], ancre: [0, 3.9, hallR + porchD + 1.0], decalage: [-120, 26] },
};

/** Ordre de lecture des lieux (listes, labels). */
export const ORDRE_LIEUX: LieuSlug[] = ["entree", "hall", "energie", "sante", "communication"];

/** Pose qui regarde une aile en biais depuis le côté du hall, en surplomb. */
function poseAile(slug: SalleSlug): CameraPose {
  const [px, , pz] = surAile(slug, 3.2, 0, -8.4);
  return { position: [px, 8.2, pz], cible: surAile(slug, LM + 0.4, 1.3), fov: 40 };
}

/**
 * Poses de caméra nommées. `hero` : vue d'ensemble de l'accueil ; `ensemble` : plan du musée ;
 * `entree` : face à la porte verte ; `hall` : le hall (la clé) ; une pose par aile.
 */
export const POSES: Record<"hero" | "ensemble" | "entree" | "hall" | SalleSlug, CameraPose> = {
  hero: { position: [12.5, 10.2, 22.5], cible: [0, 1.2, 0], fov: 36 },
  ensemble: { position: [15.5, 26, 28], cible: [0, 0.6, 1.0], fov: 38 },
  entree: { position: [3.6, 2.5, 17.8], cible: [0, 1.7, 8.2], fov: 40 },
  hall: { position: [4.4, 5.6, 12.8], cible: [0, 1.5, 0], fov: 40 },
  energie: poseAile("energie"),
  sante: poseAile("sante"),
  communication: poseAile("communication"),
};

/** Bornes des OrbitControls en vue d'ensemble (angle polaire en radians, distance en mètres). */
export const LIMITES_ORBITE = { minPolar: 0.62, maxPolar: 1.2, minDistance: 12, maxDistance: 54 } as const;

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
