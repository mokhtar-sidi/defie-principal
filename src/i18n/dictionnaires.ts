/**
 * Textes de l'interface, par langue. Le dictionnaire anglais est typé sur le français : une clé manquante
 * ne compile pas. Aucune phrase n'est construite par concaténation : les formes variables sont des fonctions.
 * Les textes des pièces sont dans `src/data/exhibits.json`.
 */
import type { Langue } from "./config";

const fr = {
  meta: {
    titre: "Mémoires de 2046 — un musée de 2006 à 2046",
    gabarit: "%s · Mémoires de 2046",
    description:
      "Six ailes, une pièce par année de 2006 à 2046 : santé, technologie, espace, intelligence artificielle, énergie, défense. Le réel sourcé jusqu’en 2026, puis des projections fondées sur des projets réels.",
  },
  ui: {
    allerAuContenu: "Aller au contenu",
    marque: "Mémoires de 2046",
    langue: "Langue",
    ailes: "Ailes du musée",
    fermer: "Fermer",
    pied: "Mémoires de 2046 · Équipe 404 · Nuit de l’Info 2026. Jusqu’en 2026, chaque pièce cite sa source. Au-delà, chaque projection nomme le projet réel dont elle part.",
  },
  accueil: {
    surtitre: "Musée · 2006 → 2046",
    titre: "Quarante et une années, six ailes.",
    chapo: "Entrez dans une aile et marchez : chaque pas est une année. Le réel jusqu’en 2026, sourcé ; au-delà, des projections tirées de projets qui existent.",
    entrer: "Entrer",
    pieces: (n: number) => `${n} pièces`,
    heros: (n: number) => `${n} pièces majeures`,
    legendeReel: "Réel et sourcé",
    legendeFutur: "Projection fondée sur un projet réel",
    aide: "Glissez pour regarder autour de vous · cliquez une porte pour y entrer",
    passer: "Passer l’entrée",
  },
  musee: {
    defiler: "Défilez pour vous approcher des pièces · remontez pour revenir au hall",
    fiche: "Lire la fiche",
    ficheDe: (annee: number, titre: string) => `Fiche ${annee} : ${titre}`,
    precedente: "Pièce précédente",
    suivante: "Pièce suivante",
    frise: "Aller à une année",
    aujourdhui: "Aujourd’hui",
    statut: { real: "Réel", planned: "Prévu", speculative: "Spéculatif" },
    pourquoi: "Pourquoi c’est important",
    chiffres: "En chiffres",
    objectifs: "Objectifs du projet réel",
    source: "Source",
    fondeSur: "Fondé sur",
    nouvelOnglet: "(nouvel onglet)",
    autresAiles: "Autres ailes",
    retourHall: "Retour au hall",
    ensemble: "Vue d’ensemble de la salle",
    chargement: "La galerie s’allume…",
    sansWebgl: "Votre navigateur n’affiche pas la 3D : les pièces restent accessibles par la frise et les fiches.",
  },
  chargement: {
    surtitre: "Mémoires de 2046 · le musée ouvre",
    etapes: { moteur: "Ouverture des portes", objets: "Installation des pièces", lumiere: "Réglage des lumières", pret: "Bienvenue" },
  },
  introuvable: {
    titre: "Page introuvable",
    texte: "Ce souvenir s’est effacé.",
    retour: "Revenir au musée",
  },
};

export type Dictionnaire = typeof fr;

const en: Dictionnaire = {
  meta: {
    titre: "Memories of 2046 — a museum from 2006 to 2046",
    gabarit: "%s · Memories of 2046",
    description:
      "Six wings, one exhibit per year from 2006 to 2046: health, technology, space, artificial intelligence, energy, defense. Sourced facts up to 2026, then projections grounded in real projects.",
  },
  ui: {
    allerAuContenu: "Skip to content",
    marque: "Memories of 2046",
    langue: "Language",
    ailes: "Museum wings",
    fermer: "Close",
    pied: "Memories of 2046 · Team 404 · Nuit de l’Info 2026. Up to 2026, every exhibit cites its source. Beyond, every projection names the real project it starts from.",
  },
  accueil: {
    surtitre: "Museum · 2006 → 2046",
    titre: "Forty-one years, six wings.",
    chapo: "Enter a wing and walk: every step is a year. Sourced facts up to 2026; beyond, projections drawn from projects that exist.",
    entrer: "Enter",
    pieces: (n: number) => `${n} exhibits`,
    heros: (n: number) => `${n} major exhibits`,
    legendeReel: "Real and sourced",
    legendeFutur: "Projection grounded in a real project",
    aide: "Drag to look around · click a door to enter",
    passer: "Skip the entrance",
  },
  musee: {
    defiler: "Scroll to approach the exhibits · scroll back up to return to the hall",
    fiche: "Read the label",
    ficheDe: (annee: number, titre: string) => `${annee} label: ${titre}`,
    precedente: "Previous exhibit",
    suivante: "Next exhibit",
    frise: "Go to a year",
    aujourdhui: "Today",
    statut: { real: "Real", planned: "Planned", speculative: "Speculative" },
    pourquoi: "Why it matters",
    chiffres: "In numbers",
    objectifs: "Targets of the real project",
    source: "Source",
    fondeSur: "Based on",
    nouvelOnglet: "(new tab)",
    autresAiles: "Other wings",
    retourHall: "Back to the hall",
    ensemble: "Overview of the hall",
    chargement: "The gallery lights up…",
    sansWebgl: "Your browser cannot display 3D: every exhibit stays available through the timeline and the labels.",
  },
  chargement: {
    surtitre: "Memories of 2046 · the museum opens",
    etapes: { moteur: "Opening the doors", objets: "Installing the exhibits", lumiere: "Setting the lights", pret: "Welcome" },
  },
  introuvable: {
    titre: "Page not found",
    texte: "This memory has faded.",
    retour: "Back to the museum",
  },
};

export const DICTIONNAIRES: Record<Langue, Dictionnaire> = { fr, en };
