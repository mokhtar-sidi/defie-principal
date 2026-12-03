/**
 * Où se déroule la visite dans la maquette du musée ? Les quatre pièces de la visite sont exposées dans une même aile
 * (la salle Espace) : la caméra s'en approche pas à pas, de la vue d'ensemble de l'aile (étape 1) jusqu'à son fond (étape 4).
 * Les poses et les positions viennent TOUTES de `museumLayout.ts` : aucune coordonnée absolue ici, seulement des repères
 * relatifs à l'aile (distance le long de son axe, retrait sur le côté, hauteur).
 */
import { ANGLE_AILE, DIM, LIEUX, ORDRE_LIEUX, POSES, surAile, type CameraPose, type LieuSlug, type Vec3 } from "@/components/three/museumLayout";
import type { SalleSlug } from "@/data/collection";
import type { NumeroEtape } from "@/data/visite";

const estAile = (s: LieuSlug): s is SalleSlug => s !== "hall" && s !== "entree";

/** L'aile de la visite : la salle Espace. Repli (plan qui n'a pas cette aile) : la première aile du plan, puis le hall. */
export const LIEU_VISITE: LieuSlug = LIEUX.espace ? "espace" : (ORDRE_LIEUX.find((s) => estAile(s) && LIEUX[s]) ?? "hall");

/** Lieu mis en valeur (anneau au sol, étiquette) à chaque étape. */
export const LIEU_DE_L_ETAPE: Record<NumeroEtape, LieuSlug> = { 1: LIEU_VISITE, 2: LIEU_VISITE, 3: LIEU_VISITE, 4: LIEU_VISITE };

/** Avancée de la caméra le long de l'aile, de 0 (vue d'ensemble de l'aile) à 1 (le fond de l'aile). */
const AVANCEE: Record<NumeroEtape, number> = { 1: 0, 2: 0.36, 3: 0.68, 4: 1 };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const melange = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/**
 * Vue rapprochée du fond de l'aile : en retrait sur le côté, juste au-dessus du toit, face à l'objet-repère de l'aile.
 * Le fond de l'aile est lu dans `LIEUX` (centre de l'objet-repère), projeté sur l'axe de l'aile.
 */
function poseFond(aile: SalleSlug): CameraPose {
  const centre = LIEUX[aile].centre;
  const th = ANGLE_AILE[aile];
  const u = centre[0] * Math.cos(th) + centre[2] * Math.sin(th);
  const v = -centre[0] * Math.sin(th) + centre[2] * Math.cos(th);
  return { position: surAile(aile, u - 2.6, 3.4, v - (DIM.wingW / 2 + 1.8)), cible: centre, fov: 40 };
}

/** Pose de caméra d'une étape : sur le trajet entre la vue de l'aile (`POSES`) et son fond. */
export function poseDeLEtape(n: NumeroEtape): CameraPose {
  const depart = POSES[LIEU_VISITE] ?? POSES.hero;
  if (!estAile(LIEU_VISITE) || !LIEUX[LIEU_VISITE]) return depart;
  const fond = poseFond(LIEU_VISITE);
  const k = AVANCEE[n];
  return { position: melange(depart.position, fond.position, k), cible: melange(depart.cible, fond.cible, k), fov: lerp(depart.fov, fond.fov, k) };
}
