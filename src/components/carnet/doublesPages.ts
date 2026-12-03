import { doublePage, getPiece, type Piece } from "@/data/collection";
import type { CarnetEntry } from "@/lib/carnet";

/**
 * Une double page du carnet : réalisation réelle (gauche, `historique`) ↔ futur imaginé (droite, `imagine`).
 *
 * Les données associent chaque réalisation à UN futur, mais un même futur peut être celui de plusieurs réalisations
 * (8 pièces → « L'assistant IA », 6 → « La base lunaire »…) et quatre futurs ne sont visés par aucune réalisation.
 * D'où ces règles, qui ne perdent jamais une pièce gardée :
 *  1. une double page « directe » par RÉALISATION gardée (clé = son slug) ; son futur y figure, gardé ou à associer ;
 *  2. un futur affiché par plusieurs réalisations gardées apparaît sur chacune de leurs doubles pages (sa pièce est
 *     rangée une seule fois dans le panneau) : son statut « gardé » vient du carnet, jamais de la double page ;
 *  3. un futur gardé qu'aucune réalisation gardée n'affiche reçoit sa propre double page : « directe » (clé = sa
 *     réalisation associée, même absente du carnet) si cette réalisation pointe vers lui, sinon « retour » (clé = le futur).
 */
export interface DoublePageCarnet {
  /** Identité de la double page (clés React, adresse, navigation) : stable quand on ajoute ou retire d'autres pièces. */
  cle: string;
  /**
   * Slug à donner à `useCarnet().reflexion / setReflexion` : la réflexion reste attachée à CETTE double page.
   * C'est le slug de la réalisation pour une double page « directe » (clé du store) ; pour une double page « retour »,
   * un identifiant propre (`futur:<slug>`) afin qu'elle ne partage pas la réflexion de la réalisation, qui a la sienne.
   */
  cleReflexion: string;
  historique: Piece;
  imagine: Piece;
  gardeHistorique: boolean;
  gardeImagine: boolean;
  /** Date du premier ajout d'une pièce possédée par cette double page (ordre des doubles pages). */
  premierAjout: number;
}

export interface CarnetConstruit {
  doubles: DoublePageCarnet[];
  /** Pour chaque pièce gardée, la clé de la double page où elle est « chez elle » (clic dans le panneau). */
  cleDePiece: Map<string, string>;
}

interface Presence {
  ajouteLe: number;
  rang: number;
}

/** Ordre d'ajout, stable même si deux ajouts partagent la même milliseconde. */
const avant = (a: Presence, b: Presence) => a.ajouteLe - b.ajouteLe || a.rang - b.rang;

/** Slugs dans l'ordre d'ajout, sans doublon (un carnet modifié à la main pourrait en contenir). */
export function ordreDesPieces(entrees: CarnetEntry[]): string[] {
  const slugs = entrees
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.ajouteLe - b.e.ajouteLe || a.i - b.i)
    .map(({ e }) => e.slug);
  return slugs.filter((slug, i) => slugs.indexOf(slug) === i);
}

export function construireCarnet(entrees: CarnetEntry[]): CarnetConstruit {
  // Une présence par pièce connue (la première occurrence fait foi)
  const presences = new Map<string, Presence>();
  entrees.forEach((e, rang) => {
    if (getPiece(e.slug) && !presences.has(e.slug)) presences.set(e.slug, { ajouteLe: e.ajouteLe, rang });
  });

  const brouillons = new Map<string, Omit<DoublePageCarnet, "premierAjout">>();
  /** Futur gardé → clé de la double page qui le « possède ». */
  const proprietaire = new Map<string, string>();

  // 1. Une double page « directe » par réalisation réelle gardée
  for (const slug of presences.keys()) {
    const dp = doublePage(slug);
    if (!dp || dp.historique.slug !== slug) continue; // un futur imaginé : traité plus bas
    brouillons.set(slug, {
      cle: slug,
      cleReflexion: slug,
      historique: dp.historique,
      imagine: dp.imagine,
      gardeHistorique: true,
      gardeImagine: presences.has(dp.imagine.slug),
    });
  }

  // 2. Un futur montré par plusieurs réalisations gardées appartient à celle qui a été ajoutée la première
  for (const [cle, b] of brouillons) {
    const futur = b.imagine.slug;
    const courant = proprietaire.get(futur);
    if (courant === undefined || avant(presences.get(cle)!, presences.get(courant)!) < 0) proprietaire.set(futur, cle);
  }

  // 3. Un futur gardé qu'aucune réalisation gardée ne montre reçoit sa propre double page
  for (const slug of presences.keys()) {
    const dp = doublePage(slug);
    if (!dp || dp.imagine.slug !== slug || proprietaire.has(slug)) continue;
    const reelle = dp.historique;
    const directe = reelle.associeA === slug;
    const cle = directe ? reelle.slug : slug;
    if (!brouillons.has(cle)) {
      brouillons.set(cle, {
        cle,
        cleReflexion: directe ? reelle.slug : `futur:${slug}`,
        historique: reelle,
        imagine: dp.imagine,
        gardeHistorique: presences.has(reelle.slug),
        gardeImagine: true,
      });
    }
    proprietaire.set(slug, cle);
  }

  // 4. Ordre des doubles pages : date du premier ajout parmi les pièces qu'elles possèdent
  const triees = [...brouillons.values()]
    .map((double) => {
      const possedees: Presence[] = [];
      if (double.gardeHistorique && double.cle === double.historique.slug) possedees.push(presences.get(double.historique.slug)!);
      if (double.gardeImagine && proprietaire.get(double.imagine.slug) === double.cle) possedees.push(presences.get(double.imagine.slug)!);
      const premiere = possedees.sort(avant)[0];
      return { double, premiere };
    })
    .filter((x): x is { double: Omit<DoublePageCarnet, "premierAjout">; premiere: Presence } => x.premiere !== undefined)
    .sort((a, b) => avant(a.premiere, b.premiere));

  const doubles = triees.map(({ double, premiere }) => ({ ...double, premierAjout: premiere.ajouteLe }));

  // Double page d'accueil de chaque pièce gardée
  const cleDePiece = new Map<string, string>();
  for (const slug of presences.keys()) {
    const piece = getPiece(slug)!;
    const cle = piece.statut === "documente" ? (brouillons.has(slug) ? slug : undefined) : proprietaire.get(slug);
    if (cle) cleDePiece.set(slug, cle);
  }

  return { doubles, cleDePiece };
}

/**
 * Retrouve une double page à partir d'une demande : sa clé, ou le slug d'un futur imaginé qu'elle montre
 * (adresse `?piece=<slug>`, pièce rétablie après « Annuler »).
 */
export function indexDeDoublePage(doubles: DoublePageCarnet[], demande: string | null): number {
  if (!demande) return -1;
  const parCle = doubles.findIndex((d) => d.cle === demande);
  if (parCle >= 0) return parCle;
  const parFutur = doubles.findIndex((d) => d.imagine.slug === demande);
  if (parFutur >= 0) return parFutur;
  return doubles.findIndex((d) => d.historique.slug === demande);
}
