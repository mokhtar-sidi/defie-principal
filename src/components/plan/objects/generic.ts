/** Objet-repère de repli (salle sans objet dédié) : une stèle sur son socle, avec une bague de laiton. */
import { LANDMARK_U } from "../layout";
import { box } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_TOP, plinth } from "./plinth";
import type { ObjectSink } from "./types";

export function genericLandmark(sink: ObjectSink, u = LANDMARK_U) {
  plinth(sink, u);
  const y0 = PLINTH_TOP;
  sink.solid.solid(box(0.9, 2.0, 0.9, [u, y0 + 1.0, 0]), { color: "#e7e1ce", strength: 0.22 });
  sink.solid.solid(box(0.96, 0.12, 0.96, [u, y0 + 1.3, 0]), { color: MAQUETTE.laiton, strength: 0.3 });
}
