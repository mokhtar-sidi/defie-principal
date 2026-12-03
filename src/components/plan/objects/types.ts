import type { Drawing } from "../model/kit";

/** Segment libre en coordonnées locales ([x, y, z] par extrémité). */
export type Seg = readonly [number, number, number];

/** Ce que reçoit chaque objet-repère : le dessin d'éléments opaques et la liste des traits laiton à compléter. */
export interface ObjectSink {
  /** Éléments opaques (faces ombrées + arêtes d'encre). */
  solid: Drawing;
  /** Traits fins en laiton (croisillons, cellules, anneaux de câble). */
  brass: Seg[];
}
