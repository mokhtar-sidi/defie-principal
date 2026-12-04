/**
 * L'état de la visite, partagé entre les pages (hall, aile) et le monde 3D, qui, lui, ne se démonte jamais :
 * les pages écrivent ce que veut le visiteur (où aller, jusqu'où défiler), le monde y emmène la caméra en marchant
 * et signale en retour la pièce regardée. Un simple objet de module : lu à chaque image, sans rendu React.
 */
export interface Visite {
  /** Ce que montre la page : le hall, ou une aile (indice dans AILES). null tant qu'aucune page ne l'a dit. */
  lieu: { type: "hall" } | { type: "aile"; aile: number } | null;
  /** Progression demandée dans l'aile, en pièces (-1 : le seuil, avant la première pièce). */
  cible: number;
  reduit: boolean;
  /** Aile choisie dans le hall (clic sur une baie, ou liste au clavier). */
  choix: number | null;
  survol: number | null;
  /** Passer la marche d'entrée. */
  passer: boolean;
  /** Le monde signale la pièce regardée et les clics sur les pièces ; les pages s'y abonnent. */
  surIndice: ((aile: number, i: number) => void) | null;
  surOuvrir: ((aile: number, i: number) => void) | null;
}

export const visite: Visite = {
  lieu: null,
  cible: 0,
  reduit: false,
  choix: null,
  survol: null,
  passer: false,
  surIndice: null,
  surOuvrir: null,
};
