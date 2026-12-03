/** Socle rond commun aux objets-repères des ailes. Repère local de l'aile : u vers le fond, v latéral. */
import { LANDMARK_U, SLAB } from "../layout";
import { cyl } from "../model/kit";
import type { ObjectSink } from "./types";

export const PLINTH_R = 1.7;
export const PLINTH_H = 0.28;
/** Hauteur du dessus du socle (à poser les objets dessus). */
export const PLINTH_TOP = SLAB + PLINTH_H;

export function plinth(sink: ObjectSink, u = LANDMARK_U) {
  sink.solid.solid(cyl(PLINTH_R, PLINTH_R + 0.07, PLINTH_H, 48, [u, SLAB + PLINTH_H / 2, 0]), { color: "#ece5d2", strength: 0.1, threshold: 40 });
}
