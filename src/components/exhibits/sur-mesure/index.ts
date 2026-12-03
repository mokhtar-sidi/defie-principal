import type { ExhibitMeta } from "../types";
import { EXHIBITS_HEROS_A } from "./herosA";
import { EXHIBITS_HEROS_B } from "./herosB";

/** Pièces qui ont un modèle 3D sur mesure ; toutes les autres utilisent le relief générique du registre. */
export const EXHIBITS_SUR_MESURE: ExhibitMeta[] = [...EXHIBITS_HEROS_A, ...EXHIBITS_HEROS_B];
