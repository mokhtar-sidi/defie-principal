import { IMAGES } from "@/data/story";

/** Descriptions alternatives des 12 pièces (image de repli, canvas 3D). Sobres : on décrit l'objet, pas le rendu. */
const DESCRIPTIONS: Record<string, string> = {
  "centrale-nouakchott-2013":
    "Maquette de la centrale solaire Cheikh Zayed : de longues rangées de panneaux photovoltaïques alignés face au soleil.",
  "solar-impulse-2-2016": "Section d'aile de l'avion Solar Impulse 2, recouverte de cellules solaires.",
  "aile-cartographe-2042": "Maquette imaginée d'un drone cartographe à aile solaire.",
  "cle-salle-de-lecture-2046": IMAGES.cle.alt,
  "drones-medicaux-ghana-2019": "Maquette d'un drone de livraison médicale, comme ceux qui desservent les centres de santé isolés du Ghana.",
  "vaccin-rts-s-2021": "Flacon de vaccin antipaludique RTS,S, de la taille d'une main d'enfant refermée.",
  "colis-oued-2035": "Maquette imaginée d'un colis médical porté par un petit chariot sur câble, au-dessus d'un oued.",
  "alerte-glaciere-2038": "Maquette imaginée d'une glacière à vaccins équipée d'un capteur de température et d'une alerte.",
  "convention-handicap-2006": "Livre en braille, pour dire que l'information doit pouvoir être lue par tous.",
  "cable-ace-nouakchott-2012":
    "Tronçon de câble sous-marin ACE présenté en coupe : des couches d'acier, de cuivre et de plastique autour des fibres optiques.",
  "billet-tactile-2029": "Maquette imaginée d'un billet de musée à reliefs tactiles, posé sur son lecteur.",
  "bibliotheque-hors-ligne-2032": "Maquette imaginée d'un boîtier de bibliothèque qui garde un récit enregistré, même hors connexion.",
};

export function descriptionPiece(slug: string, repli: string): string {
  return DESCRIPTIONS[slug] ?? repli;
}
