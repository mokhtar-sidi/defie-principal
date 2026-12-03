/**
 * Vitrine « Pièce n° 1 » au centre du hall : piédestal, cloche de verre (dessinée avec la coque du hall)
 * et la clé en laiton de la salle de lecture, posée avec son étiquette ivoire.
 */
import * as THREE from "three";
import { SLAB } from "../layout";
import { Drawing, box, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import type { Seg } from "./types";

export const VITRINE = { w: 1.15, pedH: 0.88, glassH: 0.78 };

/** Piédestal, clé et étiquette (opaques). Renvoie aussi les traits laiton de la clé. */
export function keyVitrineSolid(solid: Drawing, brass: Seg[]) {
  const { w, pedH } = VITRINE;
  const y = SLAB;
  solid.solid(box(w + 0.1, 0.12, w + 0.1, [0, y + 0.06, 0]), { color: "#e5dec9", strength: 0.12 });
  solid.solid(box(w, pedH - 0.12, w, [0, y + 0.12 + (pedH - 0.12) / 2, 0]), { color: "#f1ecdc", strength: 0.2 });
  solid.solid(box(w + 0.08, 0.06, w + 0.08, [0, y + pedH + 0.03, 0]), { color: "#e5dec9", strength: 0.12 });

  // clé : anneau, tige, deux dents ; couchée sur le piédestal
  const top = y + pedH + 0.06;
  const ang = -0.35;
  const keyAt = (g: THREE.BufferGeometry, dx: number, dy: number, dz: number) => {
    g.rotateY(ang);
    g.translate(dx * Math.cos(ang) + dz * Math.sin(ang), top + dy, -dx * Math.sin(ang) + dz * Math.cos(ang));
    return g;
  };
  const brassC = { color: MAQUETTE.laiton, strength: 0.3, threshold: false as const, smooth: true };
  const ring = new THREE.TorusGeometry(0.15, 0.04, 8, 24).rotateX(Math.PI / 2);
  solid.solid(keyAt(ring, -0.3, 0.04, 0), brassC);
  solid.solid(keyAt(cyl(0.032, 0.032, 0.62, 10, [0, 0, 0], "x"), 0.12, 0.04, 0), brassC);
  solid.solid(keyAt(box(0.05, 0.05, 0.14, [0, 0, 0]), 0.34, 0.04, 0.07), { color: MAQUETTE.laiton, strength: 0.3 });
  solid.solid(keyAt(box(0.05, 0.05, 0.1, [0, 0, 0]), 0.24, 0.04, 0.05), { color: MAQUETTE.laiton, strength: 0.3 });
  // étiquette ivoire reliée à l'anneau
  solid.solid(keyAt(box(0.26, 0.012, 0.16, [0, 0, 0]), -0.5, 0.012, 0.18), { color: "#fbf8ef", strength: 0.1 });
  void brass;
}

/** Cloche de verre : dessinée avec la coque (translucide, arêtes encre). */
export function keyVitrineGlass(): THREE.BufferGeometry {
  const { w, pedH, glassH } = VITRINE;
  return box(w - 0.06, glassH, w - 0.06, [0, SLAB + pedH + 0.06 + glassH / 2, 0]);
}
