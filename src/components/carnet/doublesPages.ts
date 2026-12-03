import { doublePage, type Piece } from "@/data/collection";
import type { CarnetEntry } from "@/lib/carnet";

/** Une double page du carnet : réalisation historique (gauche) ↔ futur imaginé (droite). */
export interface DoublePageCarnet {
  /** Slug de la pièce historique de la paire : sert d'identifiant et de clé des réflexions. */
  cle: string;
  historique: Piece;
  imagine: Piece;
  gardeHistorique: boolean;
  gardeImagine: boolean;
  /** Date du premier ajout d'une pièce de la paire (ordre des doubles pages). */
  premierAjout: number;
}

/** Slugs dans l'ordre d'ajout (stable, même si deux ajouts partagent la même milliseconde). */
export function ordreDesPieces(entrees: CarnetEntry[]): string[] {
  return entrees
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.ajouteLe - b.e.ajouteLe || a.i - b.i)
    .map(({ e }) => e.slug);
}

/** Une double page par paire présente dans le carnet, dans l'ordre du premier ajout. */
export function construireDoublesPages(entrees: CarnetEntry[]): DoublePageCarnet[] {
  const parCle = new Map<string, DoublePageCarnet & { rang: number }>();
  entrees.forEach((entree, rang) => {
    const dp = doublePage(entree.slug);
    if (!dp) return;
    const cle = dp.historique.slug;
    const estHistorique = entree.slug === dp.historique.slug;
    const existante = parCle.get(cle);
    if (existante) {
      if (estHistorique) existante.gardeHistorique = true;
      else existante.gardeImagine = true;
      if (entree.ajouteLe < existante.premierAjout || (entree.ajouteLe === existante.premierAjout && rang < existante.rang)) {
        existante.premierAjout = entree.ajouteLe;
        existante.rang = rang;
      }
    } else {
      parCle.set(cle, {
        cle,
        historique: dp.historique,
        imagine: dp.imagine,
        gardeHistorique: estHistorique,
        gardeImagine: !estHistorique,
        premierAjout: entree.ajouteLe,
        rang,
      });
    }
  });
  return [...parCle.values()]
    .sort((a, b) => a.premierAjout - b.premierAjout || a.rang - b.rang)
    .map(({ rang: _rang, ...double }) => double);
}

/** Clé de double page pour un slug quelconque (historique ou imaginé). */
export function cleDeDoublePage(slug: string): string | undefined {
  return doublePage(slug)?.historique.slug;
}
