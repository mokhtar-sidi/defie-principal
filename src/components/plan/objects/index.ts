import type { SalleSlug } from "@/data/collection";
import { dnaHelix } from "./dna";
import { genericLandmark } from "./generic";
import { smartphone } from "./smartphone";
import { telescope } from "./telescope";
import { tokamak } from "./tokamak";
import type { ObjectSink } from "./types";

export { cadran } from "./cadran";
export type { ObjectSink, Seg } from "./types";

/** Dessine l'objet-repère d'une aile dans le repère local de l'aile. */
export type Landmark = (sink: ObjectSink) => void;

const LANDMARKS: Partial<Record<SalleSlug, Landmark>> = {
  numerique: smartphone,
  espace: telescope,
  sante: dnaHelix,
  energie: tokamak,
};

/** L'objet-repère d'une salle (stèle de repli si la salle n'en a pas). */
export const landmarkOf = (slug: string): Landmark => LANDMARKS[slug as SalleSlug] ?? genericLandmark;
