/**
 * Registre des objets du théâtre. Ordre de résolution d'un identifiant :
 *  1. modèle écrit pour la frise (modeles/*) ;
 *  2. modèle détaillé du musée (exhibits/sur-mesure : Curiosity, Falcon 9, Vikram, base lunaire) ;
 *  3. pictogramme en relief de la pièce (tout slug de la collection) ;
 *  4. sinon, le cadran 2006 → 2046 (jamais d'écran vide).
 */
import type { ComponentType } from "react";
import { getExhibit } from "@/components/exhibits/registry";
import { MODELES_FUTUR } from "./modeles/futur";
import { MODELES_PASSE } from "./modeles/passe";
import { MODELES_MUSEE } from "./modeles/musee";
import { MODELES_COMMUNS } from "./modeles/communs";

const MODELES: Record<string, ComponentType> = { ...MODELES_COMMUNS, ...MODELES_PASSE, ...MODELES_FUTUR, ...MODELES_MUSEE };

export function modele(id: string): ComponentType {
  return MODELES[id] ?? (getExhibit(id)?.Component as ComponentType | undefined) ?? MODELES_COMMUNS.cadran;
}

/** Vrai si l'identifiant a un modèle écrit ou détaillé (pas un simple relief) : sert au contrôle de couverture. */
export const aUnModele = (id: string) => id in MODELES || (getExhibit(id) !== undefined && !getExhibit(id)?.generic);
