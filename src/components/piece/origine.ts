import { PIECE_CLE, PIECE_ORIGINE, type Piece } from "@/data/collection";
import { lienRetour, type Origine } from "@/lib/navigation";

const ORIGINES: readonly Origine[] = ["salle", "chronologie", "visite", "plan", "carnet", "souvenir", "accueil"];

/** Normalise le paramètre `?from=` (chaîne, liste ou absent) : renvoie une origine connue, sinon `undefined`. */
export function origineValide(valeur: string | string[] | undefined): Origine | undefined {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  return ORIGINES.find((o) => o === v);
}

/** Étape de la visite guidée correspondant à une fiche (/visite?etape=1..4). */
const ETAPES_VISITE: Record<string, number> = { [PIECE_CLE]: 2, [PIECE_ORIGINE]: 3 };

/**
 * Lien de retour de la fiche. Repose sur `lienRetour` ; seule précision ajoutée : depuis la visite guidée,
 * on revient à l'étape de cette pièce (et non au début du parcours).
 */
export function retourFiche(from: Origine | undefined, piece: Piece): { href: string; label: string } {
  const retour = lienRetour(from, piece);
  const etape = ETAPES_VISITE[piece.slug];
  if (from === "visite" && etape) return { ...retour, href: `/visite?etape=${etape}` };
  return retour;
}
