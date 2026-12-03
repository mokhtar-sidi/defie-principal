/**
 * Objet-repère de l'aile Énergie : un panneau solaire sur pied (comme l'objet de la photographie),
 * incliné vers l'entrée de l'aile, posé sur un socle rond. Repère local de l'aile : u vers le fond, v latéral.
 */
import { LANDMARK_U, SLAB } from "../layout";
import { box, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import type { ObjectSink } from "./types";

export const PLINTH_R = 1.62;
export const PLINTH_H = 0.28;

/** Socle rond commun aux trois objets-repères. */
export function plinth(sink: ObjectSink, u = LANDMARK_U) {
  sink.solid.solid(cyl(PLINTH_R, PLINTH_R + 0.07, PLINTH_H, 44, [u, SLAB + PLINTH_H / 2, 0]), { color: "#ece5d2", strength: 0.1, threshold: 40 });
}

export function solarPanelStand(sink: ObjectSink, u = LANDMARK_U) {
  const { solid, brass } = sink;
  plinth(sink, u);
  const y0 = SLAB + PLINTH_H;

  // pied : platine, mât, traverse
  solid.solid(cyl(0.3, 0.34, 0.06, 20, [u + 0.1, y0 + 0.03, 0]), { color: "#d8d3c2", strength: 0.2, threshold: 40 });
  solid.solid(cyl(0.065, 0.075, 1.75, 14, [u + 0.1, y0 + 0.9, 0]), { color: "#cfcab8", strength: 0.25, threshold: false, smooth: true });
  solid.solid(box(0.09, 0.09, 1.9, [u + 0.14, y0 + 1.45, 0]), { color: "#cfcab8", strength: 0.2 });

  // panneau : cadre clair + verre bleu nuit, penché vers l'entrée de l'aile (−u)
  const tilt = 0.62;
  const W = 2.5;
  const Hh = 1.6;
  const cu = u + 0.02;
  const cy = y0 + 1.45;
  const rot: [number, number, number] = [0, 0, -tilt];
  solid.solid(box(0.07, Hh, W, [cu, cy, 0], rot), { color: "#d9d5c6", strength: 0.2 });
  solid.solid(box(0.02, Hh - 0.14, W - 0.14, [cu, cy, 0], rot).translate(-Math.cos(tilt) * 0.045, -Math.sin(tilt) * 0.045 * -1, 0), { color: MAQUETTE.panneau, strength: 0.34, threshold: false });

  // cellules : grille de traits laiton sur la face avant
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  // base de la pente (vers le haut) et normale avant, dans le plan (u, y)
  const bu = s;
  const by = c;
  const nu = -c;
  const ny = s;
  const off = 0.058;
  const P = (a: number, b: number): [number, number, number] => [cu + nu * off + bu * b, cy + ny * off + by * b, a];
  const hb = (Hh - 0.14) / 2;
  const ha = (W - 0.14) / 2;
  const cols = 6;
  const rows = 4;
  for (let i = 0; i <= cols; i++) {
    const a = -ha + (2 * ha * i) / cols;
    brass.push(P(a, -hb), P(a, hb));
  }
  for (let j = 0; j <= rows; j++) {
    const b = -hb + (2 * hb * j) / rows;
    brass.push(P(-ha, b), P(ha, b));
  }
}
