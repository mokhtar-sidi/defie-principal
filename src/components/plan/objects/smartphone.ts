/**
 * Objet-repère de la salle Numérique et IA : un smartphone géant debout sur son socle, penché vers le fond de l'aile,
 * écran indigo tourné vers l'entrée de l'aile avec une conversation (deux bulles en traits laiton), dos à trois objectifs.
 * Repère local de l'aile : u vers le fond, v latéral.
 */
import * as THREE from "three";
import { LANDMARK_U } from "../layout";
import { box, cyl } from "../model/kit";
import { MAQUETTE } from "@/components/three/museumLayout";
import { PLINTH_TOP, plinth } from "./plinth";
import type { ObjectSink, Seg } from "./types";

const LEAN = 0.1; // rad : le téléphone penche vers le fond de l'aile
const H = 2.5;
const W = 1.36;
const D = 0.17;
const FOOT = 0.16;

export function smartphone(sink: ObjectSink, u = LANDMARK_U) {
  const { solid, brass } = sink;
  plinth(sink, u);
  const y0 = PLINTH_TOP;
  const c = Math.cos(LEAN);
  const s = Math.sin(LEAN);
  /** Pose une géométrie construite autour du pied (origine au sol du téléphone) : penche, puis place sur le socle. */
  const place = (g: THREE.BufferGeometry) => g.rotateZ(-LEAN).translate(u, y0, 0);
  const pt = (x: number, y: number, z: number): Seg => [u + x * c + y * s, y0 - x * s + y * c, z];
  const line = (a: [number, number, number], b: [number, number, number]) => brass.push(pt(...a), pt(...b));

  // socle d'appui
  solid.solid(box(0.74, FOOT, 1.2, [u + 0.04, y0 + FOOT / 2, 0]), { color: "#d8d3c2", strength: 0.18 });
  // corps graphite, bouton latéral
  solid.solid(place(box(D, H, W, [0, FOOT + H / 2, 0])), { color: "#2c2e48", strength: 0.3 });
  solid.solid(place(box(0.05, 0.42, 0.05, [0, FOOT + 1.55, W / 2 + 0.02])), { color: "#1b1c2e", strength: 0.2 });
  // écran allumé (face tournée vers l'entrée de l'aile : −u), encoche caméra
  const xs = -D / 2 - 0.012;
  solid.solid(place(box(0.026, H - 0.26, W - 0.2, [xs, FOOT + H / 2, 0])), { color: "#5a61b8", strength: 0.2, threshold: 30 });
  solid.solid(place(box(0.034, 0.075, 0.34, [xs - 0.006, FOOT + H - 0.2, 0])), { color: "#14141b", strength: 0.1, threshold: false });

  // la conversation : deux bulles de dialogue (utilisateur à gauche, machine à droite), saisie et barre d'accueil
  const xl = xs - 0.016;
  const bubble = (v0: number, v1: number, y0b: number, y1b: number, tailLeft: boolean) => {
    const p: [number, number, number][] = [
      [xl, y0b, v0],
      [xl, y0b, v1],
      [xl, y1b, v1],
      [xl, y1b, v0],
    ];
    for (let i = 0; i < 4; i++) line(p[i], p[(i + 1) % 4]);
    const tx = tailLeft ? v0 + 0.1 : v1 - 0.1;
    line([xl, y0b, tx], [xl, y0b - 0.1, tx + (tailLeft ? -0.06 : 0.06)]);
    line([xl, y0b - 0.1, tx + (tailLeft ? -0.06 : 0.06)], [xl, y0b, tx + (tailLeft ? 0.12 : -0.12)]);
    // deux lignes de texte
    line([xl, y1b - 0.12, v0 + 0.1], [xl, y1b - 0.12, v1 - 0.1]);
    line([xl, y1b - 0.24, v0 + 0.1], [xl, y1b - 0.24, v1 - 0.28]);
  };
  const top = FOOT + H - 0.52;
  bubble(-0.48, 0.14, top - 0.48, top, true);
  bubble(-0.14, 0.48, top - 1.2, top - 0.72, false);
  const input = top - 1.82;
  line([xl, input, -0.48], [xl, input, 0.48]);
  line([xl, input, 0.48], [xl, input + 0.2, 0.48]);
  line([xl, input + 0.2, 0.48], [xl, input + 0.2, -0.48]);
  line([xl, input + 0.2, -0.48], [xl, input, -0.48]);
  line([xl, FOOT + 0.3, -0.2], [xl, FOOT + 0.3, 0.2]);

  // dos : plaque photo et trois objectifs en laiton
  const xb = D / 2 + 0.02;
  solid.solid(place(box(0.04, 0.62, 0.62, [xb, FOOT + H - 0.52, -0.3])), { color: "#1f2038", strength: 0.2 });
  for (const [yy, zz] of [
    [FOOT + H - 0.34, -0.46],
    [FOOT + H - 0.7, -0.46],
    [FOOT + H - 0.52, -0.18],
  ] as const) {
    solid.solid(place(cyl(0.085, 0.085, 0.06, 14, [xb + 0.035, yy, zz], "x")), { color: MAQUETTE.laiton, strength: 0.3, threshold: false, smooth: true });
  }
}
