"use client";

/**
 * Clé de la salle de lecture — modèle 3D RECONSTITUÉ d'après la photographie `public/images/cle.jpg`
 * (ce n'est pas un scan). Silhouettes mesurées sur la photo, laiton brossé et usé, porte-clés d'ivoire fendillé,
 * anneau d'acier à deux spires qui traverse les deux trous. Voir scripts/key/README.md.
 *
 * Contrat du registre (components/exhibits/types) : export par défaut, props ExhibitProps, ORIGINE = centre de l'emprise,
 * l'objet repose À PLAT sur le dessus du socle (y ≥ 0), taille réelle : clé ≈ 7 cm, ensemble ≈ 12 × 6 cm (1 unité = 1 m).
 * Le retournement (recto / verso) et les ombres du visualiseur passent par `three/key/KeyObject`.
 */
import type { ExhibitProps } from "@/components/exhibits/types";
import KeyObject from "./key/KeyObject";

export default function KeyModel(_props: ExhibitProps) {
  return <KeyObject />;
}
