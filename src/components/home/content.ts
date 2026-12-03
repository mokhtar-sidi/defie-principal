import { PIECE_CLE, lienPiece } from "@/data/collection";

/** Typographie française : apostrophe courbe, espaces insécables avant ; : ? ! » et après «. */
export const fr = (s: string) =>
  s
    .replace(/'/g, "’")
    .replace(/ ([;:?!»])/g, " $1")
    .replace(/« /g, "« ");

export interface Chapitre {
  id: string;
  titreId: string;
  /** Nom court (jauge de progression, boutons « aller à… »). */
  nom: string;
}

/** Les cinq chapitres de l'accueil, dans l'ordre du défilement : extérieur, puis la galerie. */
export const CHAPITRES: readonly Chapitre[] = [
  { id: "entree", titreId: "home-titre-entree", nom: "Entrée du musée" },
  { id: "portrait", titreId: "home-titre-portrait", nom: "Portrait de la gardienne" },
  { id: "voyage", titreId: "home-titre-voyage", nom: "Un voyage depuis 2046" },
  { id: "piece", titreId: "home-titre-piece", nom: "Pièce n° 1" },
  { id: "salles", titreId: "home-titre-salles", nom: "Trois salles" },
];

/** Dernier chapitre : cible de « Passer à l'essentiel ». */
export const ID_ESSENTIEL = "salles";

export const LIEN_CLE = lienPiece(PIECE_CLE, "accueil");

export const SOUS_TITRE = "Le musée numérique des réussites humaines";

export const TEXTE_PORTRAIT =
  "Gardienne de la salle de lecture, elle conserve la clé que l’Équipe 404 a rapportée de 2046.";

export const TEXTE_VOYAGE =
  "Au retour, les souvenirs de l’Équipe 404 se brouillent un peu plus chaque jour. Elle les range donc ici, dans une galerie : des personnes, des lieux et des objets ordinaires, pour que ces réussites ne se perdent pas.";

export const TEXTE_VOYAGE_NOTE = "2006 – 2026 : histoire documentée · 2027 – 2046 : scénarios imaginés";

export const LEGENDE_CLE = "Clé de la salle de lecture · Nouakchott, 2046 · scénario imaginé";

export const INTRO_SALLES = "Énergie, Santé, Communication : choisissez par quelle porte entrer.";
