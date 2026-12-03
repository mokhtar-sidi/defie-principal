/**
 * Textes de récit partagés — « Le musée des réussites de l'Humanité, 2006 → 2046 ».
 * Le projet n'a AUCUN lien avec un pays en particulier : les pièces sont les 50 réussites du document
 * « Musee des reussites 2006-2046 (FR).pdf ». Aucune photographie : seulement des dessins et de la 3D.
 * Toute parole située en 2046 appartient au RÉCIT FICTIF : l'afficher toujours avec la mention « Récit imaginé ».
 */

export const MENTION_RECIT = "Récit imaginé";
export const MENTION_SCENARIO = "Scénario imaginé";

export const TITRE_MUSEE = "Le musée des réussites de l'Humanité";
export const PERIODE_MUSEE = "2006 → 2046";
export const SOUS_TITRE_MUSEE = "33 réussites réelles, de 2006 à aujourd'hui, et 17 réussites imaginées jusqu'en 2046.";

/** Lieu et date du souvenir rapporté de 2046 (la dernière pièce du musée). */
export const LIEU_SOUVENIR = "Pôle Sud de la Lune, 2046 · Récit imaginé";

export const CITATION = {
  texte: "Ce matin-là, la Terre s'est levée au-dessus du cratère. Nous étions là pour rester.",
  signature: "Une ingénieure de la base lunaire",
  mention: MENTION_RECIT,
} as const;

export const PHRASE_VOYAGE =
  "En 2026, l'Équipe 404 revient d'un voyage en 2046 ; ses souvenirs s'effacent, alors elle ouvre ce musée pour raconter cinquante réussites humaines, de 2006 à 2046.";

/** Question qui traverse la visite guidée. */
export const QUESTION_FIL_ROUGE = "Pourquoi une base sur la Lune en 2046 ?";
