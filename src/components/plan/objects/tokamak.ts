/**
 * Objet-repère de la salle Énergie et planète : un anneau de fusion (tokamak) — chambre torique, seize bobines en laiton,
 * colonne centrale, hublots et quatre pieds — posé sur son socle. Repère local de l'aile : u vers le fond, v latéral.
 */
import * as THREE from "three";
import { LANDMARK_U } from "../layout";
import { cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_TOP, plinth } from "./plinth";
import type { ObjectSink } from "./types";
import { circleSegs, ringAround, strut } from "./util";

const R = 1.1; // grand rayon de la chambre
const r = 0.5; // rayon de sa section
const YC = 1.3; // hauteur de son plan médian au-dessus du socle
const COILS = 16;

export function tokamak(sink: ObjectSink, u = LANDMARK_U) {
  const { solid, brass } = sink;
  plinth(sink, u);
  const y0 = PLINTH_TOP;
  const T = (g: THREE.BufferGeometry) => g.translate(u, y0, 0);

  // chambre à vide : tore d'axe vertical
  const vessel = new THREE.TorusGeometry(R, r, 18, 56).rotateX(Math.PI / 2).translate(0, YC, 0);
  solid.solid(T(vessel), { color: "#dcd6c2", strength: 0.3, threshold: false, smooth: true });
  // colonne centrale (solénoïde) avec une bague de laiton
  solid.solid(T(cyl(0.2, 0.2, 2.3, 16, [0, 1.15, 0])), { color: "#c8c3af", strength: 0.26, threshold: false, smooth: true });
  solid.solid(T(cyl(0.235, 0.235, 0.12, 16, [0, 2.0, 0])), { color: MAQUETTE.laiton, strength: 0.3, threshold: false, smooth: true });
  // bobines de champ toroïdal : anneaux de laiton autour de la section de la chambre
  for (let k = 0; k < COILS; k++) {
    const a = (k / COILS) * Math.PI * 2;
    solid.solid(T(ringAround([R * Math.cos(a), YC, R * Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)], r + 0.2, 0.07, 8, 26)), { color: MAQUETTE.laiton, strength: 0.32, threshold: false, smooth: true });
  }
  // hublots entre les bobines
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 16 + (k * Math.PI) / 4;
    const p0: [number, number, number] = [(R + r - 0.05) * Math.cos(a), YC, (R + r - 0.05) * Math.sin(a)];
    const p1: [number, number, number] = [(R + r + 0.38) * Math.cos(a), YC, (R + r + 0.38) * Math.sin(a)];
    solid.solid(T(strut(p0, p1, 0.15, 12)), { color: "#b8b39f", strength: 0.26, threshold: false });
  }
  // pieds : quatre jambes entre les bobines
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 16 + (k * Math.PI) / 2;
    solid.solid(T(strut([1.42 * Math.cos(a), 0, 1.42 * Math.sin(a)], [R * Math.cos(a), YC - r + 0.05, R * Math.sin(a)], 0.075, 8, 0.06)), { color: "#a39e8a", strength: 0.24, threshold: false });
  }
  // trajet du plasma : cercle de laiton sur le dessus de la chambre
  circleSegs(brass, u, y0 + YC + r + 0.014, 0, R, 72);
}
