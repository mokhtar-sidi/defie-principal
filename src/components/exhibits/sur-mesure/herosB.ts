import type { ExhibitMeta } from "../types";
import BaseLunaire from "./BaseLunaire";
import Vikram from "./Vikram";

/**
 * Modèles sur mesure de l'agent heros-B : chandrayaan-3-2023, base-lunaire-2046.
 *  - Vikram + Pragyan sur un disque de régolithe de Ø 0,96 m (sommet : antennes fouets) ;
 *  - base lunaire 2046 (imaginée) sur un disque de Ø 1 m, la Terre sur sa tige culmine à 0,65 m.
 */
export const EXHIBITS_HEROS_B: ExhibitMeta[] = [
  { slug: "chandrayaan-3-2023", Component: Vikram, realSizeCm: 96, height: 0.5, radius: 0.48, display: "plinth" },
  { slug: "base-lunaire-2046", Component: BaseLunaire, realSizeCm: 100, height: 0.65, radius: 0.5, display: "plinth" },
];
