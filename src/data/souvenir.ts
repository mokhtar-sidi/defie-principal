/**
 * Écran 6 — « La Terre se lève » : le souvenir rapporté de 2046, la base permanente sur la Lune
 * (dernière pièce du musée, « base-lunaire-2046 »). Textes, repères, trajets, schéma de la glace.
 * Tout ce qui touche à 2046 est un SCÉNARIO IMAGINÉ : la page l'affiche en permanence (en texte, jamais en
 * pastille posée sur l'image).
 * Les coordonnées sont en pixels du DESSIN (1280 × 655) : les deux versions (trait / éclairée) ont exactement
 * le même cadrage. Elles sont calées sur la géométrie de scripts/dessins/souvenir-lune.mjs (qui génère les deux
 * dessins et imprime les points utiles) : modifier l'un, c'est vérifier l'autre.
 */
import { getPiece, PIECE_ORIGINE } from "./collection";
import { CITATION, QUESTION_FIL_ROUGE } from "./story";

/** Typographie française : apostrophe courbe, espaces insécables avant ? ! : ; » et après «. */
export const fr = (s: string): string =>
  s.replace(/'/g, "’").replace(/ ([?!:;»])/g, " $1").replace(/(«) /g, "$1 ");

export const IMAGE_L = 1280;
export const IMAGE_H = 655;

/** Les deux dessins du souvenir (aucune photographie). */
export const DESSINS = {
  trait: {
    src: "/images/souvenir-lune-trait.svg",
    alt: "La base lunaire dessinée au crayon et inachevée : à gauche, les crêtes et leurs panneaux sont tracés ; à droite, les modules ne sont qu’une esquisse qui s’efface.",
  },
  eclaire: {
    src: "/images/souvenir-lune.svg",
    alt: "Dessin à l’encre et au lavis : la base du pôle Sud de la Lune en 2046. Des panneaux solaires se dressent sur les crêtes, des modules habités aux hublots éclairés sont reliés entre eux au bord d’un cratère sombre, et la Terre se lève au-dessus de l’horizon.",
  },
} as const;

/* ───────────── Ouverture ───────────── */
export const SURTITRE = "Souvenir de 2046 · Pôle Sud de la Lune";
export const TITRE = "La Terre se lève";
export const LIEU_CARTEL = "Base lunaire · pôle Sud de la Lune · 2046";
export const LEGENDE_CROQUIS = "Un souvenir incomplet.";
export const PHRASE_CROQUIS = "Le crayon s’arrête où la mémoire s’efface.";
export const BOUTON_RETROUVER = "Retrouver le souvenir";
export const ANNONCE_RETROUVE = "Le souvenir est revenu.";
export const ANNONCE_FINALE = "Image recadrée sur les modules habités et la Terre qui se lève.";
export const ALT_TIRAGE = "Tirage encadré : la base du pôle Sud de la Lune en 2046";

/* ───────────── Trois repères : ce qui fait vivre la base ───────────── */
export type RepereNum = 1 | 2 | 3;

export interface Repere {
  id: RepereNum;
  /** Texte de l'étiquette encre (contenu dans la légende : le nom accessible le reprend). */
  court: string;
  /** Légende courte, nom accessible du repère. */
  legende: string;
  /** Une phrase de plus, affichée quand le repère est choisi. */
  detail: string;
  /** Point de la scène que l'étiquette désigne (pixels du dessin 1280 × 655). */
  ancre: { x: number; y: number };
  /** Centre de l'étiquette encre (pixels du dessin), reliée à l'ancre par un trait de rappel fin. */
  etiquette: { x: number; y: number };
  /** Zone mise en lumière quand le repère est choisi : centre et rayons en % de l'image. */
  zone: { x: number; y: number; rx: number; ry: number };
  /** Le repère ouvre le schéma (dialogue modal). */
  ouvreSchema?: boolean;
}

export const REPERES: readonly Repere[] = [
  {
    id: 1,
    court: "Panneaux des crêtes",
    legende: fr("Sur les crêtes, les panneaux captent la lumière"),
    detail: fr("Au pôle Sud, le Soleil rase l'horizon : les sommets restent éclairés la plupart du temps."),
    ancre: { x: 350, y: 146 },
    etiquette: { x: 350, y: 52 },
    zone: { x: 27.5, y: 27, rx: 21, ry: 31 },
  },
  {
    id: 2,
    court: "Glace du cratère",
    legende: fr("Au fond du cratère, la glace devient de l'eau et de l'air"),
    detail: fr("Jamais éclairé, le fond du cratère garde de la glace. Le schéma montre ce qu'on en tire."),
    ancre: { x: 150, y: 588 },
    etiquette: { x: 182, y: 468 },
    zone: { x: 20.5, y: 87, rx: 23, ry: 22 },
    ouvreSchema: true,
  },
  {
    id: 3,
    court: "Modules habités",
    legende: fr("Dans les modules, l'équipage vit et travaille"),
    detail: fr("Les hublots restent éclairés : la base est habitée en permanence, et de là partent des explorations plus lointaines."),
    ancre: { x: 1012, y: 422 },
    etiquette: { x: 835, y: 330 },
    zone: { x: 79.5, y: 63, rx: 21, ry: 27 },
  },
];

export const LISTE_TITRE = "Ce qui fait vivre la base";
export const LISTE_META = "Trois repères · la lumière, l’eau, la vie";
export const LISTE_CONSIGNE = "Choisissez un repère sur l’image ou dans la liste.";
export const LISTE_FIN = "Vous avez vu ce qui fait vivre la base. Reste la question.";
export const BOUTON_FINALE = "Voir pourquoi nous sommes restés";
export const BOUTON_CROQUIS = "Revoir le croquis";
export const BOUTON_SCHEMA = "Ouvrir le schéma de la glace";

/**
 * Liaisons (SVG, mêmes coordonnées que le dessin) : a = câble d'énergie des panneaux vers les modules,
 * b = conduite de l'eau, du robot au fond du cratère jusqu'au dôme. Tracés repris du dessin (GEO.cable, GEO.conduite).
 */
export const TRAJET = [
  {
    id: "a",
    de: 1,
    vers: 3,
    d: "M440 246C448.7 250 474 261 492 270C510 279 529.3 289.3 548 300C566.7 310.7 585.3 322.7 604 334C622.7 345.3 641.3 357.3 660 368C678.7 378.7 697.7 388.7 716 398C734.3 407.3 754.7 416.7 770 424C785.3 431.3 801.7 439 808 442",
  },
  {
    id: "b",
    de: 2,
    vers: 3,
    d: "M226 590C232 591.3 244.7 596.3 262 598C279.3 599.7 306.3 601.7 330 600C353.7 598.3 383.7 593.7 404 588C424.3 582.3 438.3 573 452 566C465.7 559 471.3 551.3 486 546C500.7 540.7 514.3 538.7 540 534C565.7 529.3 605.3 523.2 640 518C674.7 512.8 713 508.5 748 503C783 497.5 817.3 491.2 850 485C882.7 478.8 928.3 469.2 944 466",
  },
] as const;

/* ───────────── Schéma : de la glace à la vie ───────────── */
export const SCHEMA = {
  mention: "Schéma simplifié · scénario imaginé",
  titre: "De la glace à l’eau et à l’air, en quatre étapes",
  chapeau: "Au pôle Sud, la glace devient de quoi vivre sur place.",
  fermer: "Fermer le schéma",
  etapes: [
    {
      id: "extraire",
      titre: "Extraire",
      lignes: ["Des robots", "récoltent la glace", "du cratère."],
      texte: "Des robots récoltent la glace mêlée au sol, au fond du cratère jamais éclairé.",
    },
    {
      id: "fondre",
      titre: "Fondre",
      lignes: ["La chaleur", "la change", "en eau propre."],
      texte: "Chauffée, la glace devient de l’eau, que l’on filtre et purifie.",
    },
    {
      id: "separer",
      titre: "Séparer",
      lignes: ["L’électricité", "sépare l’oxygène", "et l’hydrogène."],
      texte: "L’électricité des panneaux sépare l’eau en oxygène et en hydrogène.",
    },
    {
      id: "vivre",
      titre: "Vivre",
      lignes: ["On boit, on respire,", "on refait", "le plein."],
      texte: "L’équipage boit l’eau, respire l’oxygène, et l’hydrogène sert de carburant pour repartir.",
    },
  ],
  /** Description textuelle équivalente (lue par les lecteurs d'écran). */
  description:
    "Schéma en quatre étapes, de gauche à droite : des robots récoltent la glace du cratère, la chaleur la change en eau, l’électricité des panneaux sépare l’oxygène et l’hydrogène, puis l’équipage boit, respire et refait le plein de carburant.",
} as const;

/* ───────────── Finale ───────────── */
const origine = getPiece(PIECE_ORIGINE);

export const FINALE = {
  titre: "Pourquoi nous sommes restés",
  meta: "La lumière, la glace, la Terre",
  citation: fr(CITATION.texte),
  signature: CITATION.signature,
  mention: CITATION.mention,
  question: fr(QUESTION_FIL_ROUGE),
  reponse:
    "Parce que des robots ont ouvert la route, que les fusées sont devenues réutilisables et que la glace du pôle Sud donne de quoi vivre sur place.",
  retourTrajet: "Revoir les trois repères",
  guideCarnet: "Ce souvenir peut rejoindre votre carnet.",
  gardeConfirme: "Ce souvenir est dans votre carnet.",
  suggestion: `Ajouter aussi l’origine : ${origine?.libelleCarnet ?? "Chandrayaan-3, 2023"}`,
  suggestionNote: "Elles formeront une double page dans votre carnet.",
  lienCarnet: "Ouvrir mon carnet",
  lienPlan: "Retour au plan",
} as const;
