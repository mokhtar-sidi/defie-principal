/**
 * Le cadran 2006 → 2046, au centre du hall : un anneau sur socle qui porte cinquante encoches, une par pièce du musée.
 * Trente-trois encoches pleines en laiton (réussites réelles, 2006 – 2024), dix-sept en pointillé indigo (réussites imaginées,
 * 2028 – 2046), et le repère de 2026 — la charnière — marqué par une aiguille de laiton et un fanion.
 * Repère : centre du hall en (0, 0), y vers le haut ; 2006 au fond du hall (−z), le temps tourne dans le sens des aiguilles.
 */
import * as THREE from "three";
import { NB_IMAGINEES, NB_REELLES } from "@/data/collection";
import { MAQUETTE } from "@/components/three/museumLayout";
import { CADRAN, SLAB } from "../layout";
import { box, cyl, tris } from "../model/kit";
import type { ObjectSink } from "./types";
import { circleSegs } from "./util";

const INDIGO = "#4a4f9a";

export function cadran(sink: ObjectSink) {
  const { solid, brass } = sink;
  const { plinthR, plinthH, outer, inner, plateH, notchR, notchLen } = CADRAN;
  const N = NB_REELLES + NB_IMAGINEES;
  const top = SLAB + plinthH;
  const ptop = top + plateH;
  /** Tourne une géométrie construite à « midi » (−z) vers l'encoche d'angle φ (sens horaire vu du dessus). */
  const at = (g: THREE.BufferGeometry, phi: number) => g.rotateY(-phi);
  const phiOf = (i: number) => (i / N) * Math.PI * 2;

  // socle à deux degrés
  solid.solid(cyl(plinthR + 0.14, plinthR + 0.18, 0.1, 72, [0, SLAB + 0.05, 0]), { color: "#e5dec9", strength: 0.12, threshold: 40 });
  solid.solid(cyl(plinthR, plinthR, plinthH - 0.1, 72, [0, SLAB + 0.1 + (plinthH - 0.1) / 2, 0]), { color: "#f1ecdc", strength: 0.2, threshold: 40 });

  // plateau annulaire
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const plate = new THREE.ExtrudeGeometry(shape, { depth: plateH, bevelEnabled: false, curveSegments: 72 });
  plate.rotateX(-Math.PI / 2);
  plate.translate(0, top, 0);
  solid.solid(plate, { color: "#f8f4e8", strength: 0.16, threshold: 40 });
  circleSegs(brass, 0, ptop + 0.004, 0, inner + 0.06, 90);
  circleSegs(brass, 0, ptop + 0.004, 0, outer - 0.06, 120);

  // cinquante encoches : pleines en laiton (réelles), trois points indigo (imaginées)
  for (let i = 0; i < N; i++) {
    const phi = phiOf(i);
    if (i < NB_REELLES) {
      solid.solid(at(box(0.14, 0.1, notchLen, [0, ptop + 0.05, -notchR]), phi), { color: MAQUETTE.laiton, strength: 0.3 });
    } else {
      for (const k of [-1, 0, 1]) {
        solid.solid(at(cyl(0.075, 0.075, 0.06, 10, [0, ptop + 0.03, -(notchR + k * 0.25)]), phi), { color: INDIGO, strength: 0.3, threshold: false });
      }
    }
  }

  // 2026 : l'aiguille part du moyeu, le fanion marque la charnière entre le réel et l'imaginé
  const phiM = ((NB_REELLES - 0.5) / N) * Math.PI * 2;
  solid.solid(cyl(0.2, 0.24, 0.34, 24, [0, top + 0.17, 0]), { color: MAQUETTE.laiton, strength: 0.3, threshold: false, smooth: true });
  solid.solid(new THREE.SphereGeometry(0.11, 14, 10).translate(0, top + 0.38, 0), { color: MAQUETTE.laiton, strength: 0.3, threshold: false, smooth: true });
  solid.solid(at(box(0.08, 0.05, outer - 0.1, [0, ptop + 0.06, -(outer - 0.1) / 2 - 0.05]), phiM), { color: MAQUETTE.laiton, strength: 0.3 });
  solid.solid(at(box(0.09, 0.9, 0.09, [0, top + 0.45, -(outer + 0.14)]), phiM), { color: MAQUETTE.laiton, strength: 0.3 });
  const zp = -(outer + 0.14);
  solid.solid(at(tris([0, top + 0.86, zp, 0, top + 0.56, zp, 0.5, top + 0.71, zp]), phiM), { color: MAQUETTE.laiton, strength: 0.2, twoSided: true });
}
