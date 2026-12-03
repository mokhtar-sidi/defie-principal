/**
 * Objet-repère de la salle Espace et univers : un télescope sur pilier, tube braqué vers le ciel (vers le fond de l'aile),
 * chercheur, bagues en laiton, contrepoids. Repère local de l'aile : u vers le fond, v latéral.
 */
import * as THREE from "three";
import { LANDMARK_U } from "../layout";
import { box, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_TOP, plinth } from "./plinth";
import type { ObjectSink } from "./types";
import { ringAround, strut, type V3 } from "./util";

const EL = 0.8; // rad : élévation du tube

export function telescope(sink: ObjectSink, u = LANDMARK_U) {
  const { solid } = sink;
  plinth(sink, u);
  const y0 = PLINTH_TOP;
  const at = (x: number, y: number, z: number): V3 => [u + x, y0 + y, z];
  const T = (g: THREE.BufferGeometry) => g.translate(u, y0, 0);
  const steel = { color: "#d9d3c1", strength: 0.24 } as const;

  // pilier et embase
  solid.solid(T(cyl(0.52, 0.56, 0.08, 28, [0, 0.04, 0])), { color: "#cfc9b5", strength: 0.18, threshold: 40 });
  solid.solid(T(cyl(0.15, 0.25, 1.2, 18, [0, 0.68, 0])), { ...steel, threshold: false, smooth: true });
  // tête équatoriale
  const C: V3 = [0.06, 1.3, 0];
  solid.solid(T(box(0.4, 0.3, 0.34, [0.04, 1.24, 0])), { color: "#c3bda8", strength: 0.26 });
  // tube : plus large vers l'ouverture, pare-buée, lentille
  const d: V3 = [Math.cos(EL), Math.sin(EL), 0];
  const along = (k: number, off = 0): V3 => [C[0] + d[0] * k - d[1] * off, C[1] + d[1] * k + d[0] * off, 0];
  solid.solid(strut(at(...along(-0.95)), at(...along(1.35)), 0.25, 24, 0.29), { color: "#f1ecdc", strength: 0.3, threshold: false, smooth: true });
  solid.solid(strut(at(...along(1.35)), at(...along(1.7)), 0.315, 24, 0.315), { color: "#b8b39f", strength: 0.26, threshold: false, smooth: true });
  solid.solid(strut(at(...along(1.695)), at(...along(1.715)), 0.29, 24, 0.29), { color: "#5a61b8", strength: 0.2, threshold: false });
  // arrière : porte-oculaire
  solid.solid(strut(at(...along(-0.95)), at(...along(-1.22)), 0.12, 14, 0.09), { color: "#8c8878", strength: 0.24, threshold: false, smooth: true });
  // chercheur, avec deux brides
  solid.solid(strut(at(...along(0.55, 0.42)), at(...along(1.3, 0.42)), 0.065, 12, 0.075), { color: "#e5dfcc", strength: 0.28, threshold: false, smooth: true });
  for (const k of [0.7, 1.15]) solid.solid(strut(at(...along(k, 0.28)), at(...along(k, 0.42)), 0.025, 6), { color: "#8c8878", strength: 0.2, threshold: false });
  // bagues en laiton autour du tube
  for (const k of [0.1, 0.62, 1.2]) solid.solid(ringAround(at(...along(k)), d, 0.285, 0.026, 8, 30), { color: MAQUETTE.laiton, strength: 0.3, threshold: false, smooth: true });
  // contrepoids à l'opposé du tube
  const e: V3 = [Math.sin(EL), -Math.cos(EL), 0];
  const cwEnd = at(C[0] + e[0] * 0.78, C[1] + e[1] * 0.78, 0);
  solid.solid(strut(at(...C), cwEnd, 0.04, 8), { color: "#8c8878", strength: 0.2, threshold: false });
  solid.solid(strut(at(C[0] + e[0] * 0.62, C[1] + e[1] * 0.62, 0), at(C[0] + e[0] * 0.9, C[1] + e[1] * 0.9, 0), 0.16, 16), { color: "#a39e8a", strength: 0.28, threshold: false, smooth: true });
}
