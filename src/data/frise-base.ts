/**
 * Types et constantes de la frise, sans données : importable par les composants client
 * sans embarquer la collection (les textes sont calculés côté serveur par `chapitres()` dans frise.ts).
 */
export const ANNEE_PRESENT = 2026;

export type Ere = "passe" | "futur";

/** Identifiant de l'animation d'un chapitre (voir components/frise/scenes). */
export type SceneId =
  | "cloud"
  | "smartphone"
  | "android"
  | "blockchain"
  | "electrique"
  | "vision"
  | "comete"
  | "fusee"
  | "go"
  | "attention"
  | "trouNoir"
  | "arn"
  | "webb"
  | "chat"
  | "lune"
  | "implant"
  | "traducteur"
  | "pilule"
  | "robot"
  | "fusion"
  | "egide"
  | "mars"
  | "teleportation"
  | "soulevement"
  | "bastion"
  | "kennedy"
  | "paradoxe"
  | "paix"
  | "message";

export type Ciel = "passe" | "futur" | "alerte" | "guerre" | "temps" | "paix";

/** Un objet du chapitre : son modèle 3D et son paragraphe de récit, dans la langue de la page. */
export interface Objet {
  modele: string;
  titre: string;
  recit: string;
}

export interface Reference {
  organisme: string;
  titre: string;
  url: string;
}

/** Chapitre dans une langue : ce que reçoit l'interface. */
export interface Chapitre {
  annee: number;
  ere: Ere;
  /** Titre court, comme un intertitre de film. */
  titre: string;
  /** Une phrase : ce que montre l'animation (aussi sa description accessible). */
  accroche: string;
  /** Deux phrases au plus, lues APRÈS l'animation. */
  texte: string;
  scene: SceneId;
  /** Durée de l'animation (s) : la barre de lecture s'y accorde. */
  duree: number;
  lieu?: string;
  /** Passé : références vérifiées. */
  references?: Reference[];
  /** Futur : œuvre de science-fiction qui inspire le chapitre. */
  inspiration?: string;
  /** Autres réussites de la même année (passé), en intitulés courts. */
  aussi?: string[];
  /** Ton du chapitre : la guerre des machines change la lumière de l'écran. */
  ton?: "alerte";
  /** La lumière du chapitre : couleur du ciel de la page quand on le lit. */
  ciel: Ciel;
  /** Les objets de l'année, l'invention principale d'abord. */
  objets: Objet[];
}

/** Identifiant d'ancre d'un chapitre (#a2039). */
export const ancre = (c: Pick<Chapitre, "annee">) => `a${c.annee}`;
