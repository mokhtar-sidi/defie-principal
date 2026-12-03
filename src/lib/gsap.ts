/**
 * GSAP + ScrollTrigger enregistrés une seule fois. À importer UNIQUEMENT depuis des composants client.
 *   import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
 * Pense à : respecter useQuality().reducedMotion (pas de scrub → état final direct),
 * et à nettoyer (useGSAP le fait avec { scope }).
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export { gsap, ScrollTrigger, useGSAP };
