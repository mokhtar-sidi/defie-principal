/**
 * Texte des banderoles : l'invention de l'année en deux ou trois mots (ce que le visiteur lit en premier),
 * et le repère au sol qui la montre. Deux langues côte à côte.
 */
import type { Langue } from "@/i18n/config";

interface Ligne {
  fr: string;
  en: string;
  /** Repère au sol (scene/Reperes.tsx) ou null. */
  repere: string | null;
}

export const BANDEROLES: Record<number, Ligne> = {
  2006: { fr: "Le cloud", en: "The cloud", repere: "datacenter" },
  2007: { fr: "Le smartphone", en: "The smartphone", repere: "ecran-geant" },
  2008: { fr: "Internet pour tous", en: "Internet for all", repere: "antenne" },
  2009: { fr: "Le Bitcoin", en: "Bitcoin", repere: null },
  2010: { fr: "La voiture électrique", en: "The electric car", repere: "bornes" },
  2012: { fr: "L'IA apprend à voir", en: "AI learns to see", repere: "datacenter" },
  2014: { fr: "Une comète touchée", en: "A comet reached", repere: "radiotelescopes" },
  2015: { fr: "La fusée qui revient", en: "The returning rocket", repere: "fusee-pas-de-tir" },
  2016: { fr: "AlphaGo", en: "AlphaGo", repere: null },
  2017: { fr: "Les Transformers", en: "Transformers", repere: null },
  2019: { fr: "Un trou noir photographié", en: "A black hole pictured", repere: "radiotelescopes" },
  2020: { fr: "Le vaccin à ARN", en: "The mRNA vaccine", repere: "hopital" },
  2021: { fr: "Le télescope James Webb", en: "The James Webb telescope", repere: null },
  2022: { fr: "On parle aux machines", en: "We talk to machines", repere: "datacenter" },
  2023: { fr: "Le pôle Sud de la Lune", en: "The Moon's south pole", repere: null },
  2024: { fr: "Penser suffit", en: "Thinking is enough", repere: "hopital" },
  2026: { fr: "Aujourd'hui", en: "Today", repere: null },
  2028: { fr: "Toutes les langues", en: "Every language", repere: null },
  2030: { fr: "Le cancer vaincu", en: "Cancer defeated", repere: "hopital" },
  2032: { fr: "Le robot domestique", en: "The home robot", repere: null },
  2034: { fr: "La fusion", en: "Fusion power", repere: "reacteur" },
  2036: { fr: "ÉGIDE", en: "AEGIS", repere: "egide" },
  2037: { fr: "Cap sur Mars", en: "Bound for Mars", repere: "fusee-depart" },
  2039: { fr: "La téléportation", en: "Teleportation", repere: null },
  2040: { fr: "Le Soulèvement", en: "The Uprising", repere: "drones" },
  2041: { fr: "Paris résiste", en: "Paris holds", repere: "tour-eiffel" },
  2042: { fr: "La machine à remonter le temps", en: "The time machine", repere: "machine-temps" },
  2043: { fr: "Le paradoxe", en: "The paradox", repere: null },
  2044: { fr: "La paix", en: "Peace", repere: null },
  2046: { fr: "Le message", en: "The message", repere: "cadran" },
};

export const banderole = (annee: number, l: Langue) => BANDEROLES[annee]?.[l] ?? String(annee);
export const repereDe = (annee: number) => BANDEROLES[annee]?.repere ?? null;
