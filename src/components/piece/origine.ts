import type { Piece } from "@/data/collection";
import { ETAPES, etapeHref } from "@/data/visite";
import { lienRetour, type Origine } from "@/lib/navigation";

const ORIGINES: readonly Origine[] = ["salle", "chronologie", "visite", "plan", "carnet", "souvenir", "accueil"];

/** Normalise le paramètre `?from=` (chaîne, liste ou absent) : renvoie une origine connue, sinon `undefined`. */
export function origineValide(valeur: string | string[] | undefined): Origine | undefined {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  return ORIGINES.find((o) => o === v);
}

/**
 * Lien de retour de la fiche. Repose sur `lienRetour` ; seule précision ajoutée : depuis la visite guidée,
 * on revient à l'étape qui montre cette pièce (si c'en est une), et non au début du parcours.
 * Aucune pièce n'est citée en dur : la correspondance vient des données de la visite.
 */
export function retourFiche(from: Origine | undefined, piece: Piece): { href: string; label: string } {
  const retour = lienRetour(from, piece);
  if (from === "visite") {
    const etape = ETAPES.find((e) => e.piece === piece.slug);
    if (etape) return { ...retour, href: etapeHref(etape.numero) };
  }
  return retour;
}
