import { PICTOS_ENERGIE } from "./energie";
import { PICTOS_ESPACE } from "./espace";
import { PICTOS_NUMERIQUE } from "./numerique";
import { PICTOS_SANTE } from "./sante";
import type { Picto } from "./types";

export type { Picto } from "./types";
export { PICTO_TRAIT, PICTO_VIEWBOX } from "./types";

/** Les 50 pictogrammes (un par pièce). */
export const PICTOS: Record<string, Picto> = { ...PICTOS_NUMERIQUE, ...PICTOS_ESPACE, ...PICTOS_SANTE, ...PICTOS_ENERGIE };

export const getPicto = (slug: string): Picto | undefined => PICTOS[slug];
