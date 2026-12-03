/**
 * Objet-repère de la salle Santé et vivant : une double hélice d'ADN debout sur son socle — deux brins (vert patiné et laiton)
 * reliés par des barreaux de paires de bases. Repère local de l'aile : u vers le fond, v latéral.
 */
import * as THREE from "three";
import { LANDMARK_U } from "../layout";
import { cyl } from "../model/kit";
import { PLINTH_TOP, plinth } from "./plinth";
import type { ObjectSink } from "./types";
import { strut } from "./util";

const R = 0.62; // rayon de l'hélice
const TURNS = 2.5;
const H = 2.5;
const Y_START = 0.32;
const RUNGS = 22;
const PHASE = 0.4;

class Helix extends THREE.Curve<THREE.Vector3> {
  offset: number;
  constructor(offset: number) {
    super();
    this.offset = offset;
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = PHASE + this.offset + t * TURNS * Math.PI * 2;
    return target.set(R * Math.cos(a), Y_START + t * H, R * Math.sin(a));
  }
}

export function dnaHelix(sink: ObjectSink, u = LANDMARK_U) {
  const { solid } = sink;
  plinth(sink, u);
  const y0 = PLINTH_TOP;
  const T = (g: THREE.BufferGeometry) => g.translate(u, y0, 0);

  // petite embase sous la spirale
  solid.solid(T(cyl(0.82, 0.88, 0.08, 36, [0, 0.04, 0])), { color: "#cfc9b5", strength: 0.18, threshold: 40 });
  solid.solid(T(cyl(0.1, 0.14, Y_START - 0.04, 12, [0, 0.04 + (Y_START - 0.04) / 2, 0])), { color: "#b8b39f", strength: 0.2, threshold: false });

  // les deux brins
  solid.solid(T(new THREE.TubeGeometry(new Helix(0), 120, 0.1, 10, false)), { color: "#5f9a84", strength: 0.3, threshold: false, smooth: true });
  solid.solid(T(new THREE.TubeGeometry(new Helix(Math.PI), 120, 0.1, 10, false)), { color: "#c79d48", strength: 0.3, threshold: false, smooth: true });

  // barreaux : deux demi-barreaux de couleurs différentes qui se rejoignent au centre
  for (let k = 0; k < RUNGS; k++) {
    const t = (k + 0.5) / RUNGS;
    const a = PHASE + t * TURNS * Math.PI * 2;
    const y = Y_START + t * H;
    const A: [number, number, number] = [R * Math.cos(a), y, R * Math.sin(a)];
    const B: [number, number, number] = [-A[0], y, -A[2]];
    const M: [number, number, number] = [0, y, 0];
    const [c1, c2] = k % 2 ? (["#4a4f9a", "#b0603f"] as const) : (["#b0603f", "#4a4f9a"] as const);
    solid.solid(T(strut(A, M, 0.034, 6)), { color: c1, strength: 0.26, threshold: false });
    solid.solid(T(strut(M, B, 0.034, 6)), { color: c2, strength: 0.26, threshold: false });
  }
}
