import { NB_IMAGINEES, NB_REELLES, PIECES, PIECE_SOUVENIR, SALLES, lienPiece } from "@/data/collection";

/** Typographie française : apostrophe courbe, espace insécable avant ; : ? ! » et après «. */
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

/** Les cinq chapitres de l'accueil, dans l'ordre du défilement : l'extérieur, puis la galerie. */
export const CHAPITRES: readonly Chapitre[] = [
  { id: "entree", titreId: "home-titre-entree", nom: "Entrée du musée" },
  { id: "voyage", titreId: "home-titre-voyage", nom: "Un voyage depuis 2046" },
  { id: "souvenir", titreId: "home-titre-souvenir", nom: "Le souvenir de 2046" },
  { id: "question", titreId: "home-titre-question", nom: "La question de la visite" },
  { id: "salles", titreId: "home-titre-salles", nom: "Les salles" },
];

/** Dernier chapitre : cible de « Passer à l'essentiel ». */
export const ID_ESSENTIEL = "salles";

/** Lien vers la fiche de la pièce du souvenir (le visiteur arrive de l'accueil). */
export const LIEN_SOUVENIR = lienPiece(PIECE_SOUVENIR, "accueil");

const bornes = (statut: "documente" | "imagine") => {
  const annees = PIECES.filter((p) => p.statut === statut).map((p) => p.annee);
  return `${Math.min(...annees)} – ${Math.max(...annees)}`;
};

/** Note d'honnêteté du chapitre « voyage » : ce qui est réel, ce qui est imaginé (calculée depuis les données). */
export const NOTE_VOYAGE = `Récit imaginé · ${NB_REELLES} réussites réelles (${bornes("documente")}), ${NB_IMAGINEES} scénarios imaginés (${bornes("imagine")})`;

/** Titre du dernier chapitre. */
export const TITRE_SALLES = "Quatre salles, cinquante réussites";

export const INTRO_SALLES = "Choisissez par quelle porte entrer.";

/** « Plan · 4 salles » : nombre de salles lu dans les données. */
export const KICKER_PLAN = `Plan · ${SALLES.length} salles`;
export const KICKER_VISITE = "Parcours guidé";
