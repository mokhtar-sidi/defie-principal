/**
 * Visite guidée « La route de la Lune » — quatre étapes et leurs récits, toutes tirées des 50 pièces du musée.
 *
 * Honnêteté : les étapes 1 à 3 sont de l'HISTOIRE DOCUMENTÉE (Curiosity 2012, fusées réutilisables 2015,
 * Chandrayaan-3 2023), avec lien vers leur source ; l'étape 4 (base lunaire, 2046) est un RÉCIT IMAGINÉ :
 * toute parole y est entre guillemets et porte la mention « Récit imaginé ».
 *
 * `recit` : une phrase par entrée. Chaque phrase est surlignée pendant la narration vocale
 * (synthèse du navigateur) et lue séparément, ce qui rend la pause et la reprise fiables.
 * Typographie française : espaces insécables avant « : ; ? ! » et dans les guillemets « ».
 */
import { getPiece, lienPiece, type Statut } from "./collection";
import { CITATION, MENTION_RECIT } from "./story";

export type NumeroEtape = 1 | 2 | 3 | 4;

export const NB_ETAPES = 4;
export const TITRE_VISITE = "La route de la Lune";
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
  /** Slug de la pièce montrée à cette étape (visuel : son modèle 3D / son dessin). */
  piece: string;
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

function lienSource(slug: string): LienEtape[] {
  const s = getPiece(slug)?.source;
  return s ? [{ href: s.url, label: `Source : ${s.organisme}`, externe: true, precision: `${s.titre}, nouvel onglet` }] : [];
}

export const ETAPES: EtapeVisite[] = [
  {
    numero: 1,
    piece: "curiosity-2012",
    nom: "Des robots en éclaireurs",
    lieu: "Cratère Gale, Mars · 2012",
    statut: "documente",
    mention: MENTION_DOCUMENTE,
    legende: "Le rover Curiosity · ≈ 3 m de long, 899 kg.",
    recit: [
      "Notre route commence sur Mars, en 2012.",
      "Un robot de la taille d’une voiture se pose dans le cratère Gale : il s’appelle Curiosity.",
      "Il étudie les roches et trouve des preuves que de l’eau y a coulé autrefois.",
      "Avant les humains, ce sont des robots qui partent en éclaireurs.",
    ],
    note: "Histoire documentée : Curiosity s’est posé sur Mars le 6 août 2012.",
    liens: [{ href: lienPiece("curiosity-2012", "visite"), label: "Voir la fiche de Curiosity" }, ...lienSource("curiosity-2012")],
  },
  {
    numero: 2,
    piece: "fusees-reutilisables-2015",
    nom: "La fusée qui revient",
    lieu: "Cap Canaveral, États-Unis · 2015",
    statut: "documente",
    mention: MENTION_DOCUMENTE,
    legende: "Le premier étage de la Falcon 9 · ≈ 70 m de haut.",
    recit: [
      "En 2015, une fusée fait quelque chose de nouveau : elle revient.",
      "Le premier étage de la Falcon 9 redescend et se pose debout.",
      "Une fusée que l’on réutilise rend chaque voyage beaucoup moins cher.",
      "L’espace devient une destination que l’on peut viser souvent.",
    ],
    note: "Histoire documentée : premier atterrissage réussi le 21 décembre 2015.",
    liens: [
      { href: lienPiece("fusees-reutilisables-2015", "visite"), label: "Voir la fiche des fusées réutilisables" },
      ...lienSource("fusees-reutilisables-2015"),
    ],
  },
  {
    numero: 3,
    piece: "chandrayaan-3-2023",
    nom: "De la glace au pôle Sud",
    lieu: "Pôle Sud de la Lune · 2023",
    statut: "documente",
    mention: MENTION_DOCUMENTE,
    legende: "L’atterrisseur Vikram · ≈ 2 m, 1 752 kg.",
    recit: [
      "En 2023, l’Inde pose un atterrisseur près du pôle Sud de la Lune : une première.",
      "Là-bas, le fond de certains cratères n’est jamais éclairé.",
      "De la glace d’eau pourrait s’y cacher depuis des milliards d’années.",
      "De l’eau sur place, c’est de quoi boire, fabriquer de l’air et du carburant.",
    ],
    note: "Histoire documentée : Chandrayaan-3 s’est posé le 23 août 2023.",
    liens: [{ href: lienPiece("chandrayaan-3-2023", "visite"), label: "Voir la fiche de Chandrayaan-3" }, ...lienSource("chandrayaan-3-2023")],
  },
  {
    numero: 4,
    piece: "base-lunaire-2046",
    nom: "Une base pour rester",
    lieu: "Pôle Sud de la Lune · 2046",
    statut: "imagine",
    mention: MENTION_RECIT,
    legende: "La base lunaire · modules habités ≈ 6 m.",
    recit: [
      "Retour en 2046.",
      "Au bord d’un cratère, des modules blancs sont reliés entre eux.",
      "Sur les crêtes, des panneaux solaires reçoivent la lumière presque sans interruption.",
      `« ${CITATION.texte.replace(/'/g, "’")} »`,
      "Des robots éclaireurs, des fusées qui reviennent, de la glace au pôle Sud : voilà pourquoi une base sur la Lune.",
    ],
    note: "Scénario imaginé : cette base n’existe pas encore, c’est un futur possible.",
    liens: [
      { href: "/souvenir", label: "Retrouver le souvenir de 2046" },
      { href: lienPiece("base-lunaire-2046", "visite"), label: "Voir la fiche de la base lunaire" },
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
