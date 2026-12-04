/**
 * Le musée : six ailes, une pièce au moins par année de 2006 à 2046 dans chaque aile.
 *
 * Les pièces vivent dans `exhibits.json` (une seule source, vérifiée par `scripts/verifier-exhibits.mjs`).
 *  - 2006 → 2026 : faits réels, chacun avec sa source et un ou deux chiffres réels ;
 *  - 2027 → 2046 : science-fiction ancrée, extrapolée d'un projet réel (`basedOn`, avec sa source) ;
 *    statut « planned » (calendrier officiel) ou « speculative » (notre vision).
 * Chaque aile a de 6 à 8 pièces « héros » (modèle 3D détaillé sur un grand socle) ; les autres années sont des
 * cristaux de mémoire gravés d'un emblème.
 */
import donnees from "./exhibits.json";
import type { Langue } from "@/i18n/config";

export const PREMIERE_ANNEE = 2006;
export const DERNIERE_ANNEE = 2046;
/** Dernière année réelle : au-delà, tout est projection. */
export const ANNEE_PRESENTE = 2026;

export const AILES = ["sante", "technologie", "espace", "ia", "energie", "defense"] as const;
export type Aile = (typeof AILES)[number];

export type Statut = "real" | "planned" | "speculative";

export type Texte = Record<Langue, string>;

/**
 * Emblèmes gravés dans les cristaux (dessinés en code, `components/musee/emblemes.ts`).
 * Une pièce non héros porte `model: "glyph:<emblème>"`.
 */
export const EMBLEMES = [
  "adn", "seringue", "flacon", "pilule", "coeur", "cerveau", "oeil", "main", "virus", "cellule", "visage", "microscope",
  "telephone", "puce", "nuage", "piece", "tablette", "lunettes", "antenne", "qubit", "cable", "serveur",
  "fusee", "satellite", "planete", "lune", "telescope", "rover", "comete", "trou-noir", "onde", "helice", "soleil",
  "reseau", "pion", "bulle", "robot", "proteine", "image",
  "eclair", "batterie", "eolienne", "panneau", "goutte", "feuille", "plasma", "voiture", "train", "avion",
  "cadenas", "cle", "bouclier", "vague", "alerte", "empreinte", "insecte", "radar", "globe",
] as const;
export type Embleme = (typeof EMBLEMES)[number];

/**
 * Modèles 3D détaillés des pièces héros (registre `components/theatre/registre.tsx`).
 * Une pièce héros porte `model: "hero:<modèle>"`.
 */
export const HEROS = [
  // santé
  "adn", "main-bionique", "globules", "flacon-arn", "implant", "pilule", "coeur-imprime",
  // technologie
  "serveurs", "telephone", "bitcoin", "tablette", "antenne", "quantique", "robot-maison", "montre",
  // espace
  "curiosity-2012", "rosetta", "fusees-reutilisables-2015", "ondes", "trou-noir", "webb", "base-lunaire-2046", "habitat-mars",
  // intelligence artificielle
  "reseau", "go", "transformer", "proteine", "chevalet-ia", "chat-ia",
  // énergie
  "eolienne-flottante", "voiture", "batterie-megapack", "cellule-tandem", "tokamak", "reacteur",
  // défense
  "bouee-tsunami", "sismographe", "cle-securite", "cadenas-quantique", "dart", "egide",
] as const;
export type Heros = (typeof HEROS)[number];

export interface Piece {
  /** `<aile>-<année>-<mot-clé>`, unique. */
  id: string;
  wing: Aile;
  year: number;
  title: Texte;
  isFuture: boolean;
  status: Statut;
  /** Inventeur, équipe ou organisation (réels jusqu'en 2026 ; fictifs pour une vision spéculative). */
  author: string;
  country: Texte;
  shortDesc: Texte;
  whyItMatters: Texte;
  /** Un ou deux chiffres réels (pour le futur : les objectifs officiels du projet réel). */
  realStats: Texte;
  source: string;
  /** Futur seulement : le projet ou la recherche réelle que la pièce prolonge. */
  basedOn: { label: Texte; source: string } | null;
  isHero: boolean;
  model: `glyph:${Embleme}` | `hero:${Heros}`;
}

export const PIECES = donnees as Piece[];

export const NOMS_AILES: Record<Aile, Texte> = {
  sante: { fr: "Santé et vivant", en: "Health & Life" },
  technologie: { fr: "Technologie", en: "Technology" },
  espace: { fr: "Espace", en: "Space" },
  ia: { fr: "Intelligence artificielle", en: "Artificial Intelligence" },
  energie: { fr: "Énergie et climat", en: "Energy & Climate" },
  defense: { fr: "Défense et sécurité", en: "Defense & Security" },
};

export const estAile = (x: string): x is Aile => (AILES as readonly string[]).includes(x);

/** Pièces d'une aile, dans l'ordre chronologique (plusieurs pièces possibles la même année). */
export const piecesDeAile = (aile: Aile): Piece[] => PIECES.filter((p) => p.wing === aile).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
