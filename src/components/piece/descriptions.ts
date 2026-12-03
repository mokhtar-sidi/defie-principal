import { estSurMesure } from "@/components/exhibits/registry";
import { getPiece } from "@/data/collection";

/**
 * Descriptions alternatives des 50 pièces. Sobres : on décrit ce qui est affiché, pas le rendu.
 *  - Scène 3D (`descriptionPiece`) : une phrase écrite à la main pour chaque pièce qui a un modèle sur mesure
 *    (seulement si le registre le fournit vraiment, pour ne jamais décrire un objet absent de l'écran) ;
 *    toutes les autres montrent le relief générique, décrit à partir des données (titre court, année).
 *  - Dessin de repli (`descriptionDessin`) : le pictogramme de la pièce, pour toutes.
 *  - Une pièce imaginée porte toujours la mention « Objet imaginé : il n’existe pas encore. ».
 * Les appelants ajoutent leur préfixe (« Modèle 3D. », « Dessin de la pièce. »).
 */
const SUR_MESURE: Record<string, string> = {
  "curiosity-2012":
    "Maquette du rover Curiosity : six roues sur suspension à balancier, une caisse ivoire, un mât qui porte les caméras et un bras robotique replié à l’avant. Environ 3 m de long en réalité.",
  "fusees-reutilisables-2015":
    "Maquette du premier étage d’une fusée Falcon 9, posé debout sur son aire d’atterrissage circulaire : un grand réservoir blanc, un sommet sombre à quatre ailerons et quatre pieds déployés. Environ 41 m de haut en réalité.",
  "chandrayaan-3-2023":
    "Maquette de l’atterrisseur Vikram de Chandrayaan-3, posé sur un sol de poussière lunaire : un caisson doré à quatre pieds, un panneau solaire sur le côté, et le petit rover Pragyan qui descend la rampe. Environ 2 m en réalité.",
  "base-lunaire-2046":
    "Maquette d’une base lunaire au bord d’un cratère : modules habités reliés par des couloirs, mâts solaires, rover, et la Terre montée sur une tige.",
};

const MENTION_IMAGINEE = "Objet imaginé : il n’existe pas encore.";
const NBSP = " ";
const entre = (titre: string) => `«${NBSP}${titre}${NBSP}»`;

/** Ce que montre la scène 3D. `repli` n'est utilisé que si la pièce est inconnue. */
export function descriptionPiece(slug: string, repli: string): string {
  const piece = getPiece(slug);
  if (!piece) return repli;
  const ecrite = estSurMesure(slug) ? SUR_MESURE[slug] : undefined;
  const base = ecrite ?? `Pictogramme ${entre(piece.titreCourt)} en relief, debout sur une stèle qui porte l’année ${piece.annee}.`;
  return piece.statut === "imagine" ? `${base} ${MENTION_IMAGINEE}` : base;
}

/** Ce que montre le dessin de repli (3D absente ou en mode léger) : le pictogramme de la pièce. */
export function descriptionDessin(slug: string, repli: string): string {
  const piece = getPiece(slug);
  if (!piece) return repli;
  const base = `Pictogramme ${entre(piece.titreCourt)}.`;
  return piece.statut === "imagine" ? `${base} ${MENTION_IMAGINEE}` : base;
}
