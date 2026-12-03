import KeyModel from "@/components/three/KeyModel";
import type { ExhibitMeta } from "../types";
import CentraleMaquette from "./CentraleMaquette";
import AileSolarImpulse from "./AileSolarImpulse";
import AileCartographe from "./AileCartographe";

/** Salle Énergie — propriétaire : agent « exhibits-energie » (ajuste realSizeCm / height / radius / display). */
export const EXHIBITS_ENERGIE: ExhibitMeta[] = [
  { slug: "centrale-nouakchott-2013", Component: CentraleMaquette, realSizeCm: 90, height: 0.3, radius: 0.5, display: "plinth" },
  { slug: "solar-impulse-2-2016", Component: AileSolarImpulse, realSizeCm: 120, height: 0.5, radius: 0.7, display: "hanging" },
  { slug: "aile-cartographe-2042", Component: AileCartographe, realSizeCm: 140, height: 0.4, radius: 0.7, display: "plinth" },
  // La clé : modèle fourni par components/three/KeyModel (agent « clé »)
  { slug: "cle-salle-de-lecture-2046", Component: KeyModel, realSizeCm: 7, height: 0.02, radius: 0.1, display: "vitrine" },
];
