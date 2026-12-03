/**
 * Objet-repère de l'aile Santé : un colis médical — caisse blanche à croix verte patinée sur un chariot à main.
 * Repère local de l'aile : u vers le fond, v latéral. La croix regarde l'entrée de l'aile (−u).
 */
import { LANDMARK_U, SLAB } from "../layout";
import { box, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_H, plinth } from "./solarPanelStand";
import type { ObjectSink } from "./types";

export function medicalParcel(sink: ObjectSink, u = LANDMARK_U) {
  const { solid, brass } = sink;
  plinth(sink, u);
  const y1 = SLAB + PLINTH_H;

  // chariot : plateau, 4 roues, montants et barre de poussée (côté fond de l'aile)
  const plateY = y1 + 0.34;
  solid.solid(box(1.7, 0.08, 1.35, [u, plateY, 0]), { color: "#d7d2c0", strength: 0.2 });
  for (const du of [-0.55, 0.55]) {
    for (const sv of [-1, 1]) {
      solid.solid(cyl(0.2, 0.2, 0.1, 18, [u + du, y1 + 0.2, sv * 0.78], "z"), { color: "#9d9a8f", strength: 0.2, threshold: 40 });
      solid.solid(cyl(0.05, 0.05, 0.16, 8, [u + du, y1 + 0.2, sv * 0.78], "z"), { color: "#e9e2cf", strength: 0.1, threshold: false });
    }
    brass.push([u + du, y1 + 0.2, -0.78], [u + du, y1 + 0.2, 0.78]);
  }
  for (const sv of [-1, 1]) solid.solid(box(0.06, 1.25, 0.06, [u + 0.86, plateY + 0.63, sv * 0.62]), { color: "#cfcab8", strength: 0.2 });
  solid.solid(box(0.07, 0.07, 1.32, [u + 0.86, plateY + 1.25, 0]), { color: "#cfcab8", strength: 0.2 });

  // caisse + couvercle
  const crateY = plateY + 0.04 + 0.5;
  solid.solid(box(1.3, 1.0, 1.1, [u, crateY, 0]), { color: "#fbf8ef", strength: 0.22 });
  solid.solid(box(1.38, 0.1, 1.18, [u, crateY + 0.55, 0]), { color: "#f3eedd", strength: 0.22 });
  // sangles
  for (const dv of [-0.38, 0.38]) {
    brass.push([u - 0.655, crateY - 0.5, dv], [u - 0.655, crateY + 0.5, dv]);
    brass.push([u - 0.7, crateY + 0.605, dv], [u + 0.7, crateY + 0.605, dv]);
  }

  // croix verte patinée : sur la face avant et sur le couvercle
  const green = { color: MAQUETTE.porte, strength: 0.14, threshold: false as const };
  const fx = u - 0.658;
  solid.solid(box(0.02, 0.62, 0.17, [fx, crateY + 0.02, 0]), green);
  solid.solid(box(0.02, 0.17, 0.62, [fx, crateY + 0.02, 0]), green);
  const ty = crateY + 0.606;
  solid.solid(box(0.62, 0.02, 0.17, [u, ty, 0]), green);
  solid.solid(box(0.17, 0.02, 0.62, [u, ty, 0]), green);
  // poignées latérales
  for (const sv of [-1, 1]) solid.solid(box(0.4, 0.09, 0.05, [u, crateY + 0.2, sv * 0.575]), { color: "#cfcab8", strength: 0.2 });
}
