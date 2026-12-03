"use client";

/**
 * Chêne clair de la salle Communication : même graine, même teinte et même clé de cache pour toutes les pièces
 * (pupitre du livre, berceaux du câble, plateaux de la radio) → une seule texture en mémoire.
 */
import { useSharedTextures } from "./assets";
import { woodTextures } from "./textures";

export function useOak(q: number) {
  return useSharedTextures(`oak-${q}`, () => woodTextures(11, q, { light: "#a38963", dark: "#6c5236" }));
}
