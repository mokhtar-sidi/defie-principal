/**
 * Ce qui est « en scène » : l'objet que le théâtre 3D présente, choisi par la frise au fil du défilement.
 * Petit magasin externe (useSyncExternalStore) : la frise écrit, le théâtre lit, sans re-rendre la page.
 */
import { useSyncExternalStore } from "react";
/** Ambiance de présentation (atelier de développement). */
export type Ciel = "passe" | "futur" | "alerte" | "guerre" | "temps" | "paix";



export interface EnScene {
  /** Identifiant du modèle (registre du théâtre). */
  modele: string;
  ciel: Ciel;
}

let courant: EnScene = { modele: "cadran", ciel: "passe" };
const abonnes = new Set<() => void>();

export function mettreEnScene(s: EnScene) {
  if (s.modele === courant.modele && s.ciel === courant.ciel) return;
  courant = s;
  abonnes.forEach((f) => f());
}

const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

export const useEnScene = () => useSyncExternalStore(abonner, () => courant, () => courant);
