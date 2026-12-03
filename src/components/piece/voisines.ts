import { piecesDeSalle, type Piece } from "@/data/collection";

export interface Voisines {
  /** Pièce qui précède dans l'ordre chronologique de la salle (la dernière si l'on est sur la première). */
  precedente?: Piece;
  /** Pièce qui suit (la première si l'on est sur la dernière). */
  suivante?: Piece;
  /** Trois pièces de la même salle, les plus proches dans le temps, sans doublon avec Précédent / Suivant ni l'action principale. */
  proches: Piece[];
}

/**
 * Voisines d'une pièce dans sa salle. Précédent / Suivant suivent l'ordre de la salle (on reboucle) ;
 * « Dans la même salle » propose d'autres pièces, pour que la même pièce ne soit jamais proposée deux fois sur la page.
 */
export function voisinesDeSalle(piece: Piece): Voisines {
  const liste = piecesDeSalle(piece.salle);
  const n = liste.length;
  const i = liste.findIndex((p) => p.slug === piece.slug);
  if (i < 0 || n < 2) return { proches: [] };

  const precedente = liste[(i - 1 + n) % n];
  const suivante = liste[(i + 1) % n];
  const ecart = (p: Piece) => Math.abs(p.annee - piece.annee);
  const parProximite = (a: Piece, b: Piece) => ecart(a) - ecart(b) || a.annee - b.annee;

  // L'action principale du cartel mène déjà à la pièce associée : on ne la propose pas une seconde fois
  const dejaMontrees = new Set([piece.slug, precedente.slug, suivante.slug, piece.associeA]);
  const proches = liste.filter((p) => !dejaMontrees.has(p.slug)).sort(parProximite);
  // Petite salle : on complète avec les voisines directes plutôt que d'afficher moins de trois pièces
  if (proches.length < 3) {
    const complement = [precedente, suivante].filter((p, k, t) => p.slug !== piece.slug && t.findIndex((q) => q.slug === p.slug) === k);
    proches.push(...complement.sort(parProximite));
  }
  return { precedente, suivante, proches: proches.slice(0, 3).sort((a, b) => a.annee - b.annee) };
}
