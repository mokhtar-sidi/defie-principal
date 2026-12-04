/**
 * Registre des objets du théâtre. Ordre de résolution d'un identifiant :
 *  1. modèle écrit pour la frise (modeles/*) ;
 *  2. modèle détaillé du musée (exhibits/sur-mesure : Curiosity, Falcon 9, Vikram, base lunaire) ;
 *  3. pictogramme en relief de la pièce (tout slug de la collection) ;
 *  4. sinon, le cadran 2006 → 2046 (jamais d'écran vide).
 */
import { useLoader } from "@react-three/fiber";
import type { ComponentType } from "react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getExhibit } from "@/components/exhibits/registry";
import { MODELES_FUTUR } from "./modeles/futur";
import { MODELES_PASSE } from "./modeles/passe";
import { MODELES_MUSEE } from "./modeles/musee";
import { MODELES_COMMUNS } from "./modeles/communs";

const MODELES: Record<string, ComponentType> = { ...MODELES_COMMUNS, ...MODELES_PASSE, ...MODELES_FUTUR, ...MODELES_MUSEE };

/** Aperçu de développement : « glb.nom » charge public/_apercu/nom.glb tel quel. */
const apercus = new Map<string, ComponentType>();
function apercu(nom: string): ComponentType {
  let C = apercus.get(nom);
  if (!C) {
    const url = `/_apercu/${nom}.glb`;
    C = function Apercu() {
      const g = useLoader(GLTFLoader, url);
      return <primitive object={g.scene.clone(true)} />;
    };
    apercus.set(nom, C);
  }
  return C;
}

export function modele(id: string): ComponentType {
  if (id.startsWith("glb.")) return apercu(id.slice(4));
  return MODELES[id] ?? (getExhibit(id)?.Component as ComponentType | undefined) ?? MODELES_COMMUNS.cadran;
}

/** Vrai si l'identifiant a un modèle écrit ou détaillé (pas un simple relief) : sert au contrôle de couverture. */
export const aUnModele = (id: string) => id in MODELES || (getExhibit(id) !== undefined && !getExhibit(id)?.generic);
