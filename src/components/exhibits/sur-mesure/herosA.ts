import type { ExhibitMeta } from "../types";
import Curiosity from "./Curiosity";
import Falcon9 from "./Falcon9";

/**
 * Modèles sur mesure de l'agent heros-A : curiosity-2012, fusees-reutilisables-2015.
 * Pose de trois quarts intégrée au modèle (la fiche le regarde depuis ≈ +28°) ; `yaw` laissé au défaut de la salle (−0,46),
 * qui donne le même angle de vue dans la salle que sur la fiche.
 *  - Curiosity : maquette ≈ 1:3,6 (≈ 0,85 m de long), hauteur au sommet du mât 0,62 m, emprise (coins des roues) 0,52 m.
 *  - Falcon 9 : premier étage + aire d'atterrissage au 1:42, hauteur 1,07 m, emprise (aire) 0,28 m ; taille réelle = étage (41,2 m).
 */
export const EXHIBITS_HEROS_A: ExhibitMeta[] = [
  { slug: "curiosity-2012", Component: Curiosity, realSizeCm: 300, height: 0.62, radius: 0.52, display: "plinth" },
  { slug: "fusees-reutilisables-2015", Component: Falcon9, realSizeCm: 4120, height: 1.07, radius: 0.28, display: "plinth" },
];
