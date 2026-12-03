/**
 * Pictogramme d'une pièce du musée — dessin simplifié, comme dans le document « Musée des réussites »
 * (« les dessins sont des illustrations simplifiées, pas de vraies photos »).
 *  - grille 64 × 64 (viewBox "0 0 64 64"), origine en haut à gauche, dessin contenu dans [4, 60] ;
 *  - monochrome : la couleur vient du contexte (currentColor) ; aucun texte, aucune lettre, aucun logo de marque ;
 *  - `pleins` = silhouettes pleines (attribut d de <path>, règle evenodd pour les trous) : c'est ce qui est
 *    EXTRUDÉ en relief dans la 3D, donc formes fermées, épaisseur minimale 3 unités, pas d'auto-intersection ;
 *  - `traits` = détails au trait (épaisseur 2,5, bouts ronds), facultatifs : dessinés en 2D, gravés en 3D.
 */
export interface Picto {
  pleins: string[];
  traits?: string[];
}

export const PICTO_VIEWBOX = "0 0 64 64";
export const PICTO_TRAIT = 2.5;
