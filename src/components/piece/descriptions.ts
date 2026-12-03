import { estSurMesure } from "@/components/exhibits/registry";
import { getPiece } from "@/data/collection";

/**
 * Descriptions alternatives des 50 pièces. Sobres : on décrit ce qui est affiché, pas le rendu.
 *  - Scène 3D (`descriptionPiece`) : une phrase écrite à la main pour chaque pièce qui a un modèle sur mesure
 *    (seulement si le registre le fournit vraiment, pour ne jamais décrire un objet absent de l'écran) ;
 *    toutes les autres montrent le relief générique, décrit à partir des données (titre court, année, statut).
 *  - Dessin de repli (`descriptionDessin`) : le pictogramme de la pièce, pour toutes.
 * Les appelants ajoutent leur préfixe (« Modèle 3D. », « Dessin de la pièce. »).
 */
const SUR_MESURE: Record<string, string> = {
  "curiosity-2012":
    "Maquette du rover Curiosity : un châssis sur six roues, un mât qui porte les caméras et un bras articulé. Environ 3 m de long en réalité.",
  "fusees-reutilisables-2015":
    "Maquette d’une fusée Falcon 9 : un long fuselage blanc dont l’étage inférieur, muni de jambes d’atterrissage, peut se reposer. Environ 70 m de haut en réalité.",
  "chandrayaan-3-2023":
    "Maquette de l’atterrisseur Vikram de Chandrayaan-3 : un caisson posé sur quatre jambes, un panneau solaire sur le dessus. Environ 2 m en réalité.",
  "base-lunaire-2046":
    "Maquette imaginée d’une base lunaire : des modules habités reliés entre eux, sur un sol de poussière grise. Scénario imaginé, elle n’existe pas encore.",
};

const MENTION_IMAGINEE = "Objet imaginé : il n’existe pas encore.";
const NBSP = " ";
const entre = (titre: string) => `«${NBSP}${titre}${NBSP}»`;

/** Ce que montre la scène 3D. `repli` n'est utilisé que si la pièce est inconnue. */
export function descriptionPiece(slug: string, repli: string): string {
  const piece = getPiece(slug);
  if (!piece) return repli;
  const ecrite = estSurMesure(slug) ? SUR_MESURE[slug] : undefined;
  if (ecrite) return ecrite;
  const base = `Pictogramme ${entre(piece.titreCourt)} en relief, debout sur une stèle qui porte l’année ${piece.annee}.`;
  return piece.statut === "imagine" ? `${base} ${MENTION_IMAGINEE}` : base;
}

/** Ce que montre le dessin de repli (3D absente ou en mode léger) : le pictogramme de la pièce. */
export function descriptionDessin(slug: string, repli: string): string {
  const piece = getPiece(slug);
  if (!piece) return repli;
  const base = `Pictogramme ${entre(piece.titreCourt)}.`;
  return piece.statut === "imagine" ? `${base} ${MENTION_IMAGINEE}` : base;
}
