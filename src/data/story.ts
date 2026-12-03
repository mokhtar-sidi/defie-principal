/**
 * Textes de récit partagés. Toute parole attribuée à la gardienne appartient au RÉCIT FICTIF :
 * l'afficher toujours avec la mention « Récit imaginé ».
 */

export const MENTION_RECIT = "Récit imaginé";
export const LIEU_ACCUEIL = "Nouakchott, 2046 · Récit imaginé";

export const CITATION = {
  texte: "Ce soir-là, j'ai rouvert la salle. Demain, ils avaient un examen.",
  signature: "La gardienne",
  mention: MENTION_RECIT,
} as const;

export const PHRASE_VOYAGE =
  "En 2026, l'Équipe 404 revient d'un voyage en 2046 ; ses souvenirs s'effacent, alors elle ouvre ce musée pour raconter les réussites humaines observées entre 2006 et 2046.";

export const QUESTION_FIL_ROUGE = "Pourquoi avons-nous rapporté cette clé de 2046 ?";

/** Description alternative des quatre photographies narratives. */
export const ALT = {
  gardienne:
    "La gardienne, vêtue d'une melhafa indigo, se tient devant une porte verte patinée de l'école de Nouakchott. Elle regarde vers nous, la main sur la serrure, un porte-clés ivoire pendant à ses doigts.",
  cle:
    "Une clé en laiton usé, reliée par un anneau métallique à un porte-clés ivoire fendillé, posée sur un tissu de lin sombre.",
  courEclairee:
    "La cour de l'école de Nouakchott à la tombée du jour. Sous un auvent de panneaux solaires, la porte verte est ouverte sur la gardienne ; derrière les fenêtres éclairées de la salle de lecture, trois élèves étudient.",
  courCrayon:
    "La même cour dessinée au crayon : la moitié gauche est encore en couleur, la moitié droite n'est qu'un croquis. La porte verte, les fenêtres et l'auvent se retrouvent aux mêmes endroits.",
} as const;

export const IMAGES = {
  gardienne: { src: "/images/gardienne.jpg", width: 1280, height: 720, alt: ALT.gardienne },
  cle: { src: "/images/cle.jpg", width: 1280, height: 720, alt: ALT.cle },
  courEclairee: { src: "/images/cour-eclairee.jpg", width: 1280, height: 655, alt: ALT.courEclairee },
  courCrayon: { src: "/images/cour-crayon.jpg", width: 1280, height: 655, alt: ALT.courCrayon },
} as const;

/**
 * Point d'intérêt des photos (en % de largeur / hauteur de l'image) — pour recadrer sur mobile
 * sans couper le visage, la main ni la serrure.
 */
export const FOCUS_GARDIENNE = {
  visage: { x: 0.65, y: 0.25 },
  main: { x: 0.8, y: 0.71 },
  serrure: { x: 0.855, y: 0.75 },
  /** Centre de recadrage conseillé pour object-position sur mobile. */
  recadrageX: 0.74,
} as const;
