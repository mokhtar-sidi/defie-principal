import type { ExhibitMeta } from "../types";
import LivreBraille from "./LivreBraille";
import CableACE from "./CableACE";
import BilletTactile from "./BilletTactile";
import RadioBibliotheque from "./RadioBibliotheque";

/** Salle Communication — propriétaire : agent « exhibits-communication ». */
export const EXHIBITS_COMMUNICATION: ExhibitMeta[] = [
  { slug: "convention-handicap-2006", Component: LivreBraille, realSizeCm: 30, height: 0.12, radius: 0.22, display: "plinth" },
  { slug: "cable-ace-nouakchott-2012", Component: CableACE, realSizeCm: 40, height: 0.115, radius: 0.28, display: "plinth" },
  { slug: "billet-tactile-2029", Component: BilletTactile, realSizeCm: 12, height: 0.03, radius: 0.075, display: "vitrine" },
  { slug: "bibliotheque-hors-ligne-2032", Component: RadioBibliotheque, realSizeCm: 25, height: 0.25, radius: 0.135, display: "plinth" },
];
