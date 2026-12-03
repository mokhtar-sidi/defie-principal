/**
 * Où se trouve chaque étape dans la maquette du musée ? Les poses de caméra et les positions des lieux
 * viennent TOUTES de `museumLayout.ts` : aucune coordonnée en dur ici.
 *   étape 1 → l'entrée (façade, porte verte) · étape 2 → le hall (la clé) · étape 3 → la salle Énergie (centrale 2013)
 *   étape 4 → vue d'ensemble, puis le fond se fond vers la cour éclairée de 2046.
 */
import { POSES, type CameraPose, type LieuSlug } from "@/components/three/museumLayout";
import type { NumeroEtape } from "@/data/visite";

/** Lieu mis en valeur à chaque étape (null : aucun, la photographie de la cour prend le fond). */
export const LIEU_DE_L_ETAPE: Record<NumeroEtape, LieuSlug | null> = { 1: "entree", 2: "hall", 3: "energie", 4: null };

/** Étape racontée dans chaque lieu (les autres lieux de la maquette ne servent pas à cette visite). */
export const ETAPE_DU_LIEU: Partial<Record<LieuSlug, NumeroEtape>> = { entree: 1, hall: 2, energie: 3 };

/** Lieux étiquetés sur la maquette, dans l'ordre de la visite. */
export const LIEUX_RACONTES: LieuSlug[] = ["entree", "hall", "energie"];

export function poseDeLEtape(n: NumeroEtape): CameraPose {
  switch (n) {
    case 1:
      return POSES.entree;
    case 2:
      return POSES.hall;
    case 3:
      return POSES.energie;
    default:
      return POSES.hero;
  }
}
