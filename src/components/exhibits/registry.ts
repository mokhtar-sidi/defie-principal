import { PIECES, piecesDeSalle, type SalleSlug } from "@/data/collection";
import { reliefMeta } from "./Relief";
import { EXHIBITS_SUR_MESURE } from "./sur-mesure";
import type { ExhibitMeta } from "./types";

/**
 * Registre 3D des 50 pièces (slug de la pièce → modèle 3D + métadonnées d'échelle).
 *  - modèle sur mesure si la pièce figure dans `EXHIBITS_SUR_MESURE` (sur-mesure/index.ts) ;
 *  - sinon relief générique (pictogramme extrudé sur une stèle datée, voir Relief.tsx).
 * `getExhibit(slug)` répond donc TOUJOURS pour un slug de PIECES (undefined seulement pour un slug inconnu).
 */
const surMesure = new Map(EXHIBITS_SUR_MESURE.map((e) => [e.slug, e]));

export const EXHIBITS: Record<string, ExhibitMeta> = Object.fromEntries(PIECES.map((p) => [p.slug, surMesure.get(p.slug) ?? reliefMeta(p)]));

export const getExhibit = (slug: string): ExhibitMeta | undefined => EXHIBITS[slug];

/** Vrai si la pièce a un modèle 3D sur mesure (sinon : relief générique). */
export const estSurMesure = (slug: string): boolean => surMesure.has(slug);

/** Toutes les pièces d'une salle (chacune a une entrée 3D), dans l'ordre chronologique. */
export const exhibitsDeSalle = (salle: SalleSlug): ExhibitMeta[] => piecesDeSalle(salle).map((p) => EXHIBITS[p.slug]);
