import type { ComponentType } from "react";

/**
 * Contrat d'une pièce exposée en 3D.
 *  - export par défaut = composant R3F rendant un <group> ;
 *  - ORIGINE = centre de la base de l'objet, l'objet s'élève vers +Y (y = 0 = dessus du socle) ;
 *  - 1 unité de scène = 1 mètre ; l'objet est exposé à sa taille de maquette, pas à l'échelle réelle ;
 *  - aucun asset réseau (pas de HDR/GLB distant) ; matériaux PBR, ombres via castShadow ;
 *  - doit rester léger (< ~15 k triangles) et fonctionner sans props.
 */
export interface ExhibitProps {
  /** Éclaté / coupe éventuelle, de 0 (fermé) à 1 (ouvert). Facultatif. */
  explode?: number;
}

export interface ExhibitMeta {
  slug: string;
  Component: ComponentType<ExhibitProps>;
  /** Plus grande dimension RÉELLE de l'objet exposé, en cm (sert à l'échelle crédible dans la salle). */
  realSizeCm: number;
  /** Hauteur de l'objet de présentation, en unités de scène (posé à y = 0). */
  height: number;
  /** Rayon d'emprise au sol, en unités de scène. */
  radius: number;
  /** Mode de présentation conseillé. */
  display: "plinth" | "vitrine" | "hanging";
}
