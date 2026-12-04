/**
 * Textes de l'interface et textes montrés dans les animations, par langue.
 * Le dictionnaire anglais est typé sur le français : une clé manquante ne compile pas.
 * Aucune phrase n'est construite par concaténation : les formes variables sont des fonctions.
 */
import type { Langue } from "./config";

const fr = {
  meta: {
    titre: "Mémoires de 2046 — une invention par année, de 2006 à 2046",
    gabarit: "%s · Mémoires de 2046",
    description:
      "Nous revenons de 2046 et nos souvenirs s’effacent. Une invention par année, expliquée par une animation : seize années réelles et sourcées, puis le futur que nous avons vu.",
  },
  ui: {
    allerAuContenu: "Aller au contenu",
    marque: "Mémoires de 2046",
    allerAuFutur: "Aller au futur",
    langue: "Langue",
    surtitre: "Mémoires de 2046 · Équipe 404",
    premisse: "Nous revenons de 2046. Nos souvenirs s’effacent. Voici ce qu’il en reste : une invention par année, à regarder avant de lire.",
    commencer: (annee: number) => `Commencer en ${annee}`,
    annees: "Années",
    aujourdhui: "Aujourd’hui",
    charniere: "Jusqu’ici, tout est vrai et sourcé. À partir d’ici, tout est imaginé : c’est ce que nous avons vu là-bas.",
    imagine: "Scénario imaginé",
    aussiEn: (annee: number) => `Aussi en ${annee} :`,
    references: (annee: number) => `Références ${annee}`,
    nouvelOnglet: "(nouvel onglet)",
    inspireDe: "Inspiré de",
    ecart: (n: number) => (n === 0 ? "Cette année" : n > 0 ? `Dans ${n} ${n === 1 ? "an" : "ans"}` : `Il y a ${-n} ${n === -1 ? "an" : "ans"}`),
    defiler: "Faites défiler pour décoller",
    enSavoirPlus: "En savoir plus",
    fermer: "Fermer",
    pause: "Pause",
    lecture: "Lecture",
    pauseAnnee: (annee: number) => `Mettre en pause l’animation de ${annee}`,
    lectureAnnee: (annee: number) => `Relancer l’animation de ${annee}`,
    pied: "Mémoires de 2046 · Équipe 404 · Nuit de l’Info 2026. Les années 2006 à 2024 citent leurs sources ; tout ce qui suit 2026 est un récit imaginé, inspiré du cinéma de science-fiction.",
  },
  scenes: {
    android: "un système offert à tous les fabricants",
    chat: "chat",
    chien: "chien",
    comete: "Philae · comète 67P",
    fusee: "prête à revoler",
    attention: ["Le", "chat", "dort", "sur", "le", "tapis", "chaud"],
    trouNoir: "galaxie M87",
    arn: "la cellule apprend la forme du virus",
    question: "Pourquoi le ciel est bleu ?",
    lune: "pôle Sud lunaire",
    traducteur: { dit: "Salam !", entendu: "Bonjour !", reponse: "Konnichiwa", rendu: "Marhaba !" },
    pilule: "aussi simple qu’un cachet contre la migraine",
    taches: ["vaisselle", "jardin", "compagnie"],
    egide: "É G I D E · elle ne dort jamais",
    montre: "Touchez la montre",
    montreAction: (ville: string) => `Toucher la montre : se téléporter à ${ville}`,
    tour: "Touchez la tour",
    tourAction: "Toucher la tour Eiffel : émettre l’onde de brouillage",
    dallas: "Dallas · 22.11.1963",
    paradoxe: "des souvenirs s’effacent",
    message: "Équipe 404 · ici, maintenant",
  },
  introuvable: {
    titre: "Page introuvable",
    texte: "Ce souvenir s’est effacé.",
    retour: "Revenir à la frise",
  },
};

export type Dictionnaire = typeof fr;
export type TextesScenes = Dictionnaire["scenes"];

const en: Dictionnaire = {
  meta: {
    titre: "Memories of 2046 — one invention a year, from 2006 to 2046",
    gabarit: "%s · Memories of 2046",
    description:
      "We are back from 2046 and our memories are fading. One invention a year, explained by an animation: sixteen real, sourced years, then the future we saw.",
  },
  ui: {
    allerAuContenu: "Skip to content",
    marque: "Memories of 2046",
    allerAuFutur: "Go to the future",
    langue: "Language",
    surtitre: "Memories of 2046 · Team 404",
    premisse: "We are back from 2046. Our memories are fading. Here is what is left: one invention a year, to watch before you read.",
    commencer: (annee: number) => `Start in ${annee}`,
    annees: "Years",
    aujourdhui: "Today",
    charniere: "Up to here, everything is true and sourced. From here on, everything is imagined: it is what we saw out there.",
    imagine: "Imagined scenario",
    aussiEn: (annee: number) => `Also in ${annee}:`,
    references: (annee: number) => `References ${annee}`,
    nouvelOnglet: "(new tab)",
    inspireDe: "Inspired by",
    ecart: (n: number) => (n === 0 ? "This year" : n > 0 ? `In ${n} ${n === 1 ? "year" : "years"}` : `${-n} ${n === -1 ? "year" : "years"} ago`),
    defiler: "Scroll to take off",
    enSavoirPlus: "Learn more",
    fermer: "Close",
    pause: "Pause",
    lecture: "Play",
    pauseAnnee: (annee: number) => `Pause the ${annee} animation`,
    lectureAnnee: (annee: number) => `Play the ${annee} animation`,
    pied: "Memories of 2046 · Team 404 · Nuit de l’Info 2026. The years 2006 to 2024 cite their sources; everything after 2026 is an imagined story, inspired by science-fiction cinema.",
  },
  scenes: {
    android: "a system given to every manufacturer",
    chat: "cat",
    chien: "dog",
    comete: "Philae · comet 67P",
    fusee: "ready to fly again",
    attention: ["The", "cat", "sleeps", "on", "the", "warm", "rug"],
    trouNoir: "galaxy M87",
    arn: "the cell learns the virus's shape",
    question: "Why is the sky blue?",
    lune: "lunar south pole",
    traducteur: { dit: "Salam!", entendu: "Hello!", reponse: "Konnichiwa", rendu: "Marhaba!" },
    pilule: "as simple as a headache pill",
    taches: ["dishes", "garden", "company"],
    egide: "A E G I S · it never sleeps",
    montre: "Touch the watch",
    montreAction: (ville: string) => `Touch the watch: teleport to ${ville}`,
    tour: "Touch the tower",
    tourAction: "Touch the Eiffel Tower: send out the jamming wave",
    dallas: "Dallas · 11.22.1963",
    paradoxe: "memories are fading",
    message: "Team 404 · here, now",
  },
  introuvable: {
    titre: "Page not found",
    texte: "This memory has faded.",
    retour: "Back to the timeline",
  },
};

export const DICTIONNAIRES: Record<Langue, Dictionnaire> = { fr, en };
