/**
 * Données et mise en page de la chronologie (écran 3 : « De 2006 à 2046 »).
 * Aucune donnée n'est dupliquée : tout vient de `@/data/collection`. Ce fichier n'ajoute que la géométrie
 * de la frise (`disposer`) et quelques utilitaires d'affichage.
 */
import {
  ANNEE_CHARNIERE,
  ANNEE_DEBUT,
  ANNEE_FIN,
  SALLES,
  piecesChronologiques,
  type Piece,
  type SalleSlug,
} from "@/data/collection";

export type FiltreSalle = "toutes" | SalleSlug;
/** Côté de la ligne de temps où la carte est accrochée (frise) ; seulement un repère visuel dans la liste. */
export type Cote = "haut" | "bas";

export const DEBUT = ANNEE_DEBUT;
export const FIN = ANNEE_FIN;
export const CHARNIERE = ANNEE_CHARNIERE;

export const ENTREES: Piece[] = piecesChronologiques();
/** Histoire documentée : les réussites réelles. */
export const AVANT: Piece[] = ENTREES.filter((p) => p.statut === "documente");
/** Futurs imaginés : les réussites imaginées. */
export const APRES: Piece[] = ENTREES.filter((p) => p.statut === "imagine");

/** Bornes réelles des deux périodes ; la charnière tombe entre les deux. */
export const DEBUT_AVANT = AVANT.length ? AVANT[0].annee : DEBUT;
export const FIN_AVANT = AVANT.length ? AVANT[AVANT.length - 1].annee : CHARNIERE;
export const DEBUT_APRES = APRES.length ? APRES[0].annee : CHARNIERE;
export const FIN_APRES = APRES.length ? APRES[APRES.length - 1].annee : FIN;

/** Graduations candidates : une par décennie (la frise ne garde que celles couvertes par les pièces affichées). */
export const GRADUATIONS: number[] = Array.from({ length: Math.floor((FIN - DEBUT) / 10) + 1 }, (_, i) => DEBUT + i * 10);

/** Typographie française : apostrophes courbes, espaces insécables avant ; : ? ! et »… */
export function typo(texte: string): string {
  return texte
    .replace(/'/g, "’")
    .replace(/ ([;:?!»])/g, " $1")
    .replace(/(«) /g, "$1 ");
}

export function nomSalle(slug: SalleSlug): string {
  return SALLES.find((s) => s.slug === slug)?.nom ?? slug;
}

/** Nom court d'une salle pour les onglets (« Numérique et IA » → « Numérique »). */
export function nomCourt(slug: SalleSlug): string {
  return nomSalle(slug).split(" et ")[0];
}

export function libelleFiltre(filtre: FiltreSalle): string {
  return filtre === "toutes" ? "Toutes les salles" : `Salle ${nomSalle(filtre)}`;
}

/** Nombre de pièces par salle (compteurs des onglets). */
export const NB_PAR_SALLE: Record<SalleSlug, number> = SALLES.reduce(
  (acc, s) => ({ ...acc, [s.slug]: ENTREES.filter((p) => p.salle === s.slug).length }),
  {} as Record<SalleSlug, number>,
);

/* ═══════════════ Mise en page de la frise ═══════════════
 * Toutes les distances sont en « largeurs de carte » (unité u) : la frise reste juste quelle que soit la taille
 * de la fenêtre (en CSS : `calc(50cqw + var(--u) * var(--carte-w))`). Les pièces sont posées dans l'ordre
 * chronologique, une carte au-dessus puis une carte au-dessous de la ligne, ce qui divise par deux l'espace
 * nécessaire ; plusieurs pièces d'une même année se suivent simplement. La charnière (2026) sépare les deux
 * périodes ; une zone du côté bas lui est réservée pour son ruban (intitulés des deux périodes). */

/** Espace libre entre deux cartes du même côté. */
const ECART = 0.105;
/** Décalage entre deux repères consécutifs (les côtés alternent : deux cartes du même côté sont à `2 × PAS`). */
const PAS = (1 + ECART) / 2;
/** Dégagement entre le trait de la charnière et la première carte de la période suivante. */
const DEGAGE = 0.16;
/** Emprise du ruban de la charnière, côté bas, à gauche et à droite du trait. */
const RUBAN_GAUCHE = 1.5;
const RUBAN_DROIT = 1.4;

export interface Placement {
  /** Position sur la frise, en largeurs de carte depuis la première pièce affichée. */
  u: number;
  cote: Cote;
}

/** Un arrêt des boutons Précédent / Suivant : une pièce ou la charnière. */
export interface Repere {
  u: number;
  libelle: string;
}

export interface Graduation {
  annee: number;
  u: number;
}

export interface Disposition {
  placements: Record<string, Placement>;
  /** Position de la charnière. */
  charniere: number;
  /** Position de la dernière pièce = distance de panoramique (en largeurs de carte). */
  total: number;
  /** Repères d'arrêt, triés. */
  arrets: Repere[];
  /** Correspondance position → année, linéaire par morceaux : `[u, année]`, trié par `u`. */
  courbe: Array<[number, number]>;
  /** Graduations décennales couvertes par les pièces affichées. */
  graduations: Graduation[];
}

const arrondi = (x: number) => Math.round(x * 10000) / 10000;

/** Année correspondant à la position `u` (constante sous un groupe d'une même année, linéaire entre deux groupes). */
export function anneeAu(courbe: ReadonlyArray<readonly [number, number]>, u: number): number {
  if (!courbe.length) return DEBUT;
  if (u <= courbe[0][0]) return courbe[0][1];
  for (let i = 1; i < courbe.length; i++) {
    const [u1, a1] = courbe[i];
    if (u <= u1) {
      const [u0, a0] = courbe[i - 1];
      return u1 === u0 ? a1 : a0 + ((u - u0) / (u1 - u0)) * (a1 - a0);
    }
  }
  return courbe[courbe.length - 1][1];
}

/** Position d'une année (la première pièce de l'année, ou interpolée entre deux groupes). */
export function uDeAnnee(courbe: ReadonlyArray<readonly [number, number]>, annee: number): number {
  if (!courbe.length) return 0;
  if (annee <= courbe[0][1]) return courbe[0][0];
  for (let i = 1; i < courbe.length; i++) {
    const [u1, a1] = courbe[i];
    const [u0, a0] = courbe[i - 1];
    if (annee <= a1) return a1 === a0 ? u0 : u0 + ((annee - a0) / (a1 - a0)) * (u1 - u0);
  }
  return courbe[courbe.length - 1][0];
}

/** Calcule la position et le côté de chaque pièce affichée, la charnière, la longueur totale et les graduations. */
export function disposer(visibles: readonly Piece[]): Disposition {
  const placements: Record<string, Placement> = {};
  const noeuds: Array<{ u: number; piece: Piece }> = [];
  let finHaut = -Infinity; // bord droit de la dernière carte posée de chaque côté
  let finBas = -Infinity;
  let precedent = -PAS;
  let rang = 0;

  const poser = (piece: Piece) => {
    const cote: Cote = rang % 2 === 0 ? "haut" : "bas";
    const fin = cote === "haut" ? finHaut : finBas;
    const u = arrondi(Math.max(precedent + PAS, fin + ECART));
    placements[piece.slug] = { u, cote };
    noeuds.push({ u, piece });
    if (cote === "haut") finHaut = u + 1;
    else finBas = u + 1;
    precedent = u;
    rang += 1;
  };

  const documentees = visibles.filter((p) => p.statut === "documente");
  const imaginees = visibles.filter((p) => p.statut === "imagine");
  documentees.forEach(poser);

  // Charnière : après la dernière carte documentée (côté haut) et après la zone réservée au ruban (côté bas).
  const charniere = documentees.length ? arrondi(Math.max(finHaut + DEGAGE, finBas + ECART + RUBAN_GAUCHE)) : 0;
  finHaut = Math.max(finHaut, charniere + DEGAGE - ECART);
  finBas = Math.max(finBas, charniere + RUBAN_DROIT - ECART);
  precedent = Math.max(precedent, charniere);
  rang = 0; // chaque période recommence par le haut
  imaginees.forEach(poser);

  const dernier = noeuds.length ? noeuds[noeuds.length - 1].u : 0;
  const total = imaginees.length ? dernier : Math.max(dernier, charniere);

  const libelleCharniere = `${CHARNIERE} · Charnière`;
  const arrets: Repere[] = [
    ...noeuds.map(({ u, piece }) => ({ u, libelle: typo(`${piece.annee} · ${piece.titreCourt}`) })),
    { u: charniere, libelle: libelleCharniere },
  ].sort((a, b) => a.u - b.u);

  // Courbe position → année : un point au début et à la fin de chaque groupe d'une même année, plus la charnière.
  const courbe: Array<[number, number]> = [];
  for (let i = 0; i < noeuds.length; ) {
    const annee = noeuds[i].piece.annee;
    let j = i;
    while (j + 1 < noeuds.length && noeuds[j + 1].piece.annee === annee) j += 1;
    courbe.push([noeuds[i].u, annee]);
    if (j > i) courbe.push([noeuds[j].u, annee]);
    i = j + 1;
  }
  courbe.push([charniere, CHARNIERE]);
  courbe.sort((a, b) => a[0] - b[0]);

  const premiereAnnee = noeuds.length ? noeuds[0].piece.annee : DEBUT;
  const derniereAnnee = noeuds.length ? noeuds[noeuds.length - 1].piece.annee : FIN;
  const graduations: Graduation[] = GRADUATIONS.filter(
    (a) => a === CHARNIERE || (a >= premiereAnnee && a <= derniereAnnee),
  ).map((annee) => ({ annee, u: annee === CHARNIERE ? charniere : arrondi(uDeAnnee(courbe, annee)) }));

  return { placements, charniere, total, arrets, courbe, graduations };
}
