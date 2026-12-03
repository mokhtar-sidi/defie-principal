/**
 * Écran 6 — « La lumière est restée » : textes, repères, trajet de l'énergie, schéma de la batterie.
 * Tout ce qui touche à 2046 est un SCÉNARIO IMAGINÉ : la page l'affiche en permanence.
 * Les coordonnées sont exprimées en pixels de la photographie (1280 × 655) : les deux versions de la cour
 * (crayon / éclairée) ont exactement le même cadrage, alignées sur la porte verte.
 */
import { getPiece, PIECE_ORIGINE } from "./collection";
import { CITATION, QUESTION_FIL_ROUGE } from "./story";

/** Typographie française : apostrophe courbe, espaces insécables avant ? ! : ; » et après «. */
export const fr = (s: string): string =>
  s.replace(/'/g, "’").replace(/ ([?!:;»])/g, " $1").replace(/(«) /g, "$1 ");

export const IMAGE_L = 1280;
export const IMAGE_H = 655;

/* ───────────── Ouverture ───────────── */
export const SURTITRE = "Souvenir de 2046 · Nouakchott";
export const TITRE = "La lumière est restée";
export const LIEU_CARTEL = "Cour de l’école · Nouakchott · 2046";
export const LEGENDE_CROQUIS = "Un souvenir incomplet.";
export const PHRASE_CROQUIS = "Le crayon s’arrête où la mémoire s’efface.";
export const BOUTON_RETROUVER = "Retrouver le souvenir";
export const ANNONCE_RETROUVE = "Le souvenir est revenu.";
export const ANNONCE_FINALE = "Image recadrée sur la porte et les fenêtres : la gardienne et les élèves.";
export const ALT_TIRAGE = "Tirage encadré : la cour de l’école de Nouakchott en 2046";

/* ───────────── Trois repères : le trajet de l'énergie ───────────── */
export type RepereNum = 1 | 2 | 3;

export interface Repere {
  id: RepereNum;
  /** Texte de l'étiquette encre (contenu dans la légende : le nom accessible le reprend). */
  court: string;
  /** Légende courte, nom accessible du repère. */
  legende: string;
  /** Une phrase de plus, affichée quand le repère est choisi. */
  detail: string;
  /** Point de la scène que l'étiquette désigne (pixels de l'image 1280 × 655). */
  ancre: { x: number; y: number };
  /** Centre de l'étiquette encre (pixels de l'image), reliée à l'ancre par un trait de rappel fin. */
  etiquette: { x: number; y: number };
  /** Zone mise en lumière quand le repère est choisi : centre et rayons en % de l'image. */
  zone: { x: number; y: number; rx: number; ry: number };
  /** Le repère ouvre le schéma (dialogue modal). */
  ouvreSchema?: boolean;
}

export const REPERES: readonly Repere[] = [
  {
    id: 1,
    court: "Panneaux de l’auvent",
    legende: fr("Les panneaux de l'auvent captent la lumière"),
    detail: fr("Pendant la journée, ils transforment le soleil en électricité."),
    // 4ᵉ panneau, au-dessus de l'auvent ; étiquette dans le ciel, au-dessus
    ancre: { x: 500, y: 192 },
    etiquette: { x: 500, y: 112 },
    zone: { x: 33, y: 33, rx: 36, ry: 34 },
  },
  {
    id: 2,
    court: "Local technique",
    legende: fr("Une batterie, dans le local technique, la conserve"),
    detail: fr("Elle garde l'énergie du jour pour la soirée. Le schéma montre son chemin."),
    // bout du bâtiment bas, au fond à gauche, derrière l'auvent ; étiquette dans la trouée de ciel couchant
    ancre: { x: 366, y: 402 },
    etiquette: { x: 296, y: 318 },
    zone: { x: 25, y: 58, rx: 28, ry: 36 },
    ouvreSchema: true,
  },
  {
    id: 3,
    court: "Lampes",
    legende: fr("Les lampes éclairent les cahiers après le coucher du soleil"),
    detail: fr("Quand le courant du quartier s'arrête, la salle de lecture reste allumée."),
    // lampe suspendue à gauche de la grande fenêtre éclairée ; le trait suit son fil, depuis le ciel
    ancre: { x: 990, y: 311 },
    etiquette: { x: 990, y: 128 },
    zone: { x: 82, y: 54, rx: 30, ry: 40 },
  },
];

export const LISTE_TITRE = "Le trajet de l’énergie";
export const LISTE_META = "Trois repères · de la lumière à la lampe";
export const LISTE_CONSIGNE = "Choisissez un repère sur l’image ou dans la liste.";
export const LISTE_FIN = "Vous avez suivi l’énergie jusqu’aux cahiers. Reste la décision.";
export const BOUTON_FINALE = "Voir ce qu’a décidé la gardienne";
export const BOUTON_CROQUIS = "Revoir le croquis";
export const BOUTON_SCHEMA = "Ouvrir le schéma de la batterie";

/**
 * Ligne d'énergie (SVG, mêmes coordonnées que la photo) : panneaux → poteau de l'auvent → local technique
 * → fil au pied de la façade → lampe de la salle de lecture. Elle suit l'architecture et passe sous la porte,
 * jamais devant la gardienne.
 */
export const TRAJET = [
  {
    id: "a",
    de: 1,
    vers: 2,
    d: "M500 192 V209 Q500 221 488 221 H473 Q461 221 461 233 V390 Q461 402 449 402 H366",
  },
  {
    id: "b",
    de: 2,
    vers: 3,
    d: "M366 402 V485 Q366 507 388 507 H895 Q917 507 917 485 V333 Q917 311 939 311 H990",
  },
] as const;

/* ───────────── Schéma de la batterie ───────────── */
export const SCHEMA = {
  mention: "Schéma simplifié · scénario imaginé",
  titre: "Du soleil à la lampe, en quatre étapes",
  chapeau: "Le jour, l’énergie se stocke. Le soir, elle éclaire.",
  fermer: "Fermer le schéma",
  etapes: [
    {
      id: "panneaux",
      titre: "Panneaux solaires",
      lignes: ["Ils captent la", "lumière du jour."],
      texte: "Les panneaux solaires de l’auvent captent la lumière du jour et la transforment en électricité.",
    },
    {
      id: "regulateur",
      titre: "Régulateur",
      lignes: ["Il règle le courant", "pour protéger", "la batterie."],
      texte: "Le régulateur règle ce courant, pour ne pas abîmer la batterie.",
    },
    {
      id: "batterie",
      titre: "Batterie",
      lignes: ["Dans le local technique,", "elle garde l’énergie", "jusqu’au soir."],
      texte: "La batterie, rangée dans le local technique, garde l’énergie jusqu’au soir.",
    },
    {
      id: "lampes",
      titre: "Lampes",
      lignes: ["Dans la salle de lecture,", "elles éclairent", "les cahiers."],
      texte: "Les lampes de la salle de lecture s’allument avec cette énergie, même quand le courant du quartier s’arrête.",
    },
  ],
  /** Description textuelle équivalente (lue par les lecteurs d'écran). */
  description:
    "Schéma en quatre étapes, de gauche à droite : les panneaux solaires captent la lumière du jour, le régulateur règle le courant, la batterie du local technique garde l’énergie, puis les lampes de la salle de lecture éclairent les cahiers le soir.",
} as const;

/* ───────────── Finale ───────────── */
const origine = getPiece(PIECE_ORIGINE);

export const FINALE = {
  titre: "La décision de la gardienne",
  meta: "Les élèves, la porte, la lumière",
  citation: fr(CITATION.texte),
  signature: CITATION.signature,
  mention: CITATION.mention,
  question: fr(QUESTION_FIL_ROUGE),
  reponse:
    "Pour se souvenir qu’une énergie bien gardée peut ouvrir une porte, le soir, à des élèves qui préparent leur examen.",
  retourTrajet: "Revoir le trajet de l’énergie",
  guideCarnet: "Ce souvenir peut rejoindre votre carnet.",
  gardeConfirme: "Ce souvenir est dans votre carnet.",
  suggestion: `Ajouter aussi l’origine : ${origine?.libelleCarnet ?? "Nouakchott, 2013"}`,
  suggestionNote: "Elles formeront une double page dans votre carnet.",
  lienCarnet: "Ouvrir mon carnet",
  lienPlan: "Retour au plan",
} as const;
