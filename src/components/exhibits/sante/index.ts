import type { ExhibitMeta } from "../types";
import DroneMedical from "./DroneMedical";
import FlaconRTSS from "./FlaconRTSS";
import ColisOued from "./ColisOued";
import GlaciereAlerte from "./GlaciereAlerte";

/** Salle Santé — propriétaire : agent « exhibits-sante ». */
export const EXHIBITS_SANTE: ExhibitMeta[] = [
  { slug: "drones-medicaux-ghana-2019", Component: DroneMedical, realSizeCm: 60, height: 0.29, radius: 0.31, display: "plinth" },
  { slug: "vaccin-rts-s-2021", Component: FlaconRTSS, realSizeCm: 5, height: 0.052, radius: 0.062, display: "vitrine" },
  { slug: "colis-oued-2035", Component: ColisOued, realSizeCm: 60, height: 0.2, radius: 0.34, display: "plinth" },
  { slug: "alerte-glaciere-2038", Component: GlaciereAlerte, realSizeCm: 40, height: 0.3, radius: 0.25, display: "plinth" },
];
