/**
 * Données et petits utilitaires de la chronologie (écran 3 : « De 2006 à 2046 »).
 * Aucune donnée n'est dupliquée : tout vient de `@/data/collection`.
 */
import {
  ANNEE_CHARNIERE,
  ANNEE_DEBUT,
  ANNEE_FIN,
  SALLES,
  piecesChronologiques,
  type Piece,
  type SalleSlug,
} from "@/data/collection";

export type FiltreSalle = "toutes" | SalleSlug;
/** Côté de la baseline où la carte est accrochée (frise) ; gauche/droite du fil dans la liste. */
export type Cote = "haut" | "bas";

export const DEBUT = ANNEE_DEBUT;
export const FIN = ANNEE_FIN;
export const CHARNIERE = ANNEE_CHARNIERE;
export const DUREE = FIN - DEBUT;

/** Graduations de la frise : une par décennie (2006, 2016, 2026, 2036, 2046). */
export const GRADUATIONS: number[] = Array.from({ length: Math.floor(DUREE / 10) + 1 }, (_, i) => DEBUT + i * 10);

export const ENTREES: Piece[] = piecesChronologiques();
/** 2006 → 2026 : histoire documentée. */
export const AVANT: Piece[] = ENTREES.filter((p) => p.annee <= CHARNIERE);
/** 2027 → 2046 : futurs imaginés. */
export const APRES: Piece[] = ENTREES.filter((p) => p.annee > CHARNIERE);

/** Typographie française : apostrophes courbes, espaces insécables avant ; : ? ! et »… */
export function typo(texte: string): string {
  return texte
    .replace(/'/g, "’")
    .replace(/ ([;:?!»])/g, " $1")
    .replace(/(«) /g, "$1 ");
}

export function nomSalle(slug: SalleSlug): string {
  return SALLES.find((s) => s.slug === slug)?.nom ?? slug;
}

export function libelleFiltre(filtre: FiltreSalle): string {
  return filtre === "toutes" ? "Toutes les salles" : `Salle ${nomSalle(filtre)}`;
}

/** Alternance haut/bas sur les seules entrées visibles ; les autres gardent leur place d'origine. */
export function repartirCotes(visibles: readonly Piece[]): Record<string, Cote> {
  const cotes: Record<string, Cote> = {};
  ENTREES.forEach((p, i) => {
    cotes[p.slug] = i % 2 === 0 ? "haut" : "bas";
  });
  visibles.forEach((p, i) => {
    cotes[p.slug] = i % 2 === 0 ? "haut" : "bas";
  });
  return cotes;
}

/** Position d'une année sur la frise, de 0 (2006) à 1 (2046). */
export const fraction = (annee: number): number => (annee - DEBUT) / DUREE;

/**
 * Intitulé des repères d'arrêt, pour les boutons Précédent / Suivant qui portent le titre du voisin
 * (« 2013 · Centrale solaire Cheikh Zayed », « 2026 · Charnière »). Une année = une pièce au plus.
 */
export const LIBELLES_REPERES: Record<number, string> = {
  ...Object.fromEntries(ENTREES.map((p) => [p.annee, typo(`${p.annee} · ${p.titreCourt}`)])),
  [CHARNIERE]: `${CHARNIERE} · Charnière`,
};
