/**
 * Visite guidée « Sur les traces de la clé » — quatre étapes et leurs récits.
 *
 * Honnêteté : les étapes 1, 2 et 4 sont du RÉCIT IMAGINÉ (toute parole de la gardienne est entre guillemets
 * et porte la mention « Récit imaginé ») ; l'étape 3 est de l'HISTOIRE DOCUMENTÉE (centrale solaire
 * Cheikh Zayed, 15 MW, inaugurée à Nouakchott en 2013), avec lien vers sa source.
 *
 * `recit` : une phrase par entrée. Chaque phrase est surlignée pendant la narration vocale
 * (synthèse du navigateur) et lue séparément, ce qui rend la pause et la reprise fiables.
 * Typographie française : espaces insécables ( ) avant « : ; ? ! » et dans les guillemets « ».
 */
import { PIECE_CLE, PIECE_ORIGINE, getPiece, lienPiece, type Statut } from "./collection";
import { MENTION_RECIT } from "./story";

export type NumeroEtape = 1 | 2 | 3 | 4;
export type VisuelEtape = "gardienne" | "cle" | "centrale" | "salle";

export const NB_ETAPES = 4;
export const TITRE_VISITE = "Sur les traces de la clé";
export const INTRO_VISITE = "Quatre étapes, environ trois minutes.";
export const MENTION_DOCUMENTE = "Histoire documentée";

export interface LienEtape {
  href: string;
  label: string;
  /** Lien vers un autre site : s'ouvre dans un nouvel onglet. */
  externe?: boolean;
  /** Complément réservé aux lecteurs d'écran. */
  precision?: string;
}

export interface EtapeVisite {
  numero: NumeroEtape;
  visuel: VisuelEtape;
  /** Intitulé de l'étape : liste, pastilles et titre. */
  nom: string;
  /** Lieu · année, affiché sous le titre. */
  lieu: string;
  statut: Statut;
  /** Mention d'honnêteté visible à côté du lieu. */
  mention: string;
  /** Légende courte du visuel, comme au musée. */
  legende: string;
  /** Le récit, une phrase par entrée. */
  recit: string[];
  /** Précision d'honnêteté affichée sous le récit. */
  note: string;
  /** Liens secondaires (l'action principale est dans la barre du bas). */
  liens: LienEtape[];
}

export const etapeHref = (n: number): string => `/visite?etape=${n}`;

const centrale = getPiece(PIECE_ORIGINE);
const source = centrale?.source;

export const ETAPES: EtapeVisite[] = [
  {
    numero: 1,
    visuel: "gardienne",
    nom: "Rencontrer la gardienne",
    lieu: "Nouakchott, 2046",
    statut: "imagine",
    mention: MENTION_RECIT,
    legende: "La gardienne, la main sur la serrure de la salle de lecture.",
    recit: [
      "Nouakchott, 2046. Au fond de la cour d’une école, une porte verte, patinée par les années.",
      "Voici la gardienne, dans sa melhafa indigo.",
      "Dans sa main, une clé : celle de la salle de lecture.",
      "« Quand le courant s’arrête dans le quartier, la salle reste allumée », nous dit-elle.",
      "Cette clé, elle ne la quitte jamais : c’est une promesse faite aux élèves.",
    ],
    note: `${MENTION_RECIT} : la gardienne et ses paroles appartiennent à la fiction.`,
    liens: [],
  },
  {
    numero: 2,
    visuel: "cle",
    nom: "Examiner la clé",
    lieu: "Nouakchott, 2046",
    statut: "imagine",
    mention: MENTION_RECIT,
    legende: "Clé de la salle de lecture · taille réelle ≈ 7 cm, porte-clés ≈ 4,5 cm.",
    recit: [
      "Approchez-vous : du laiton usé, un anneau d’acier, un porte-clés d’ivoire fendillé.",
      "Elle ne mesure qu’environ sept centimètres.",
      "Chaque éraflure raconte un geste répété, soir après soir.",
      "Faites-la tourner sous la lumière : le laiton y garde la trace des mains.",
      "Pourquoi avons-nous rapporté cette clé de 2046 ? C’est la question qui guide cette visite.",
    ],
    note: `${MENTION_RECIT} : cette clé appartient à la fiction de 2046.`,
    liens: [{ href: lienPiece(PIECE_CLE, "visite"), label: "Observer la clé en détail" }],
  },
  {
    numero: 3,
    visuel: "centrale",
    nom: "Découvrir la centrale de 2013",
    lieu: "Nouakchott, 2013",
    statut: "documente",
    mention: MENTION_DOCUMENTE,
    legende: "Maquette de la centrale solaire Cheikh Zayed · ≈ 90 cm de large.",
    recit: [
      "Remontons à 2013, toujours à Nouakchott.",
      "Cette année-là, la centrale solaire Cheikh Zayed est inaugurée.",
      "Elle aligne 15 MW de panneaux face au soleil.",
      "Sa maquette montre le geste le plus simple : transformer la lumière du jour en électricité.",
      "Ici, rien n’est imaginé : c’est l’origine bien réelle de l’histoire que raconte la clé.",
    ],
    note: centrale?.noteDate ?? "La date désigne l’inauguration de cette centrale.",
    liens: [
      { href: lienPiece(PIECE_ORIGINE, "visite"), label: "Voir la fiche de la centrale" },
      ...(source
        ? [
            {
              href: source.url,
              label: `Lire la source : ${source.organisme}`,
              externe: true,
              precision: `${source.titre}, s’ouvre dans un nouvel onglet`,
            },
          ]
        : []),
    ],
  },
  {
    numero: 4,
    visuel: "salle",
    nom: "Retrouver la salle éclairée en 2046",
    lieu: "Nouakchott, 2046",
    statut: "imagine",
    mention: MENTION_RECIT,
    legende: "La cour de l’école à la tombée du jour, fenêtres éclairées.",
    recit: [
      "Retour en 2046, un soir de coupure.",
      "Dans la cour, les panneaux de l’auvent ont capté la lumière du jour ; une batterie l’a gardée.",
      "Derrière les fenêtres, la salle de lecture est allumée : des élèves préparent leur examen.",
      "« Ce soir-là, j’ai rouvert la salle. Demain, ils avaient un examen. »",
      "Nous avons rapporté cette clé pour ne pas oublier cette lumière.",
    ],
    note: "Scénario imaginé : cette soirée n’a pas eu lieu, c’est un futur possible.",
    liens: [
      { href: "/plan", label: "Quitter la visite" },
      { href: etapeHref(1), label: "Recommencer la visite" },
    ],
  },
];

export const getEtape = (n: number): EtapeVisite => ETAPES[Math.min(NB_ETAPES, Math.max(1, n)) - 1];

/** Lit `?etape=` : tout ce qui n'est pas un entier de 1 à 4 ramène à la première étape. */
export function etapeDepuisParam(valeur: string | null | undefined): NumeroEtape {
  const n = Number(valeur);
  return (Number.isInteger(n) && n >= 1 && n <= NB_ETAPES ? n : 1) as NumeroEtape;
}

