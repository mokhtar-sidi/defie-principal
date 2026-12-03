import { cableDrum } from "./cableDrum";
import { medicalParcel } from "./medicalParcel";
import { solarPanelStand } from "./solarPanelStand";
import type { ObjectSink } from "./types";
import type { SalleSlug } from "@/data/collection";

export { keyVitrineGlass, keyVitrineSolid } from "./keyVitrine";
export type { ObjectSink, Seg } from "./types";

/** Objet-repère de chaque aile, dessiné dans le repère local de l'aile. */
export const LANDMARKS: Record<SalleSlug, (sink: ObjectSink) => void> = {
  energie: solarPanelStand,
  sante: medicalParcel,
  communication: cableDrum,
};
