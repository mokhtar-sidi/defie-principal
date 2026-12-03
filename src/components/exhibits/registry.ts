import { piecesDeSalle, type SalleSlug } from "@/data/collection";
import { EXHIBITS_ENERGIE } from "./energie";
import { EXHIBITS_SANTE } from "./sante";
import { EXHIBITS_COMMUNICATION } from "./communication";
import type { ExhibitMeta } from "./types";

/** Registre des 12 pièces exposées (slug de la pièce → modèle 3D + métadonnées d'échelle). */
export const EXHIBITS: Record<string, ExhibitMeta> = Object.fromEntries(
  [...EXHIBITS_ENERGIE, ...EXHIBITS_SANTE, ...EXHIBITS_COMMUNICATION].map((e) => [e.slug, e]),
);

export const getExhibit = (slug: string): ExhibitMeta | undefined => EXHIBITS[slug];

/** Les pièces 3D d'une salle, dans l'ordre chronologique. */
export const exhibitsDeSalle = (salle: SalleSlug): ExhibitMeta[] =>
  piecesDeSalle(salle)
    .map((p) => EXHIBITS[p.slug])
    .filter((e): e is ExhibitMeta => Boolean(e));
