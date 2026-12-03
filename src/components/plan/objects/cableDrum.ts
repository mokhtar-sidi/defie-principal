/**
 * Objet-repère de l'aile Communication : une bobine de câble sous-marin (deux flasques, âme enroulée,
 * bout de câble qui retombe sur le socle). Repère local de l'aile : u vers le fond, v latéral.
 */
import * as THREE from "three";
import { LANDMARK_U, SLAB } from "../layout";
import { box, circlePoints, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_H, plinth } from "./solarPanelStand";
import type { ObjectSink } from "./types";

export function cableDrum(sink: ObjectSink, u = LANDMARK_U) {
  const { solid, brass } = sink;
  plinth(sink, u);
  const y1 = SLAB + PLINTH_H;
  const R = 1.12; // rayon des flasques
  const r = 0.74; // rayon du câble enroulé
  const half = 0.5; // demi-largeur entre flasques (le long de v)
  const cy = y1 + 0.16 + R;

  // berceau : deux cales de bois
  for (const sv of [-1, 1]) solid.solid(box(0.95, 0.16, 0.14, [u, y1 + 0.08, sv * (half + 0.06)]), { color: "#d6c9a4", strength: 0.2 });

  // flasques (axe le long de v) en laiton clair + moyeu
  for (const sv of [-1, 1]) {
    solid.solid(cyl(R, R, 0.1, 44, [u, cy, sv * (half + 0.05)], "z"), { color: "#e1c98c", strength: 0.2, threshold: 40 });
    solid.solid(cyl(0.2, 0.2, 0.06, 20, [u, cy, sv * (half + 0.11)], "z"), { color: "#b8934a", strength: 0.2, threshold: 40 });
    // boulons
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      brass.push([u + Math.cos(a) * 0.32, cy + Math.sin(a) * 0.32, sv * (half + 0.105)], [u + Math.cos(a) * 0.9, cy + Math.sin(a) * 0.9, sv * (half + 0.105)]);
    }
  }
  // câble enroulé : âme sombre + spires en traits laiton
  solid.solid(cyl(r, r, half * 2, 44, [u, cy, 0], "z"), { color: MAQUETTE.panneau, strength: 0.3, threshold: false, smooth: true });
  const turns = 9;
  for (let t = 0; t <= turns; t++) {
    const v = -half + 0.05 + ((half * 2 - 0.1) * t) / turns;
    const ring = circlePoints(r + 0.006, 0, 44);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      brass.push([u + a[0], cy + a[2], v], [u + b[0], cy + b[2], v]);
    }
  }
  // bout de câble qui retombe sur le socle
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(u - 0.5, cy - 0.54, -0.2),
    new THREE.Vector3(u - 0.86, y1 + 0.55, -0.1),
    new THREE.Vector3(u - 1.05, y1 + 0.12, 0.3),
    new THREE.Vector3(u - 0.7, y1 + 0.06, 0.95),
    new THREE.Vector3(u - 0.1, y1 + 0.06, 1.15),
  ]);
  const tube = new THREE.TubeGeometry(curve, 40, 0.055, 8, false);
  solid.solid(tube, { color: "#1b1c2c", strength: 0.2, threshold: false, smooth: true });
}
