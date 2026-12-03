"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { StatusChip } from "@/components/ui/StatusChip";
import { lienPiece, type Piece } from "@/data/collection";
import { ChampPapier } from "./ChampPapier";
import { PinceLaiton, TamponAnnee } from "./decor";
import type { DoublePageCarnet } from "./doublesPages";
import { typo } from "./typo";
import styles from "./PageCarnet.module.css";

export type Cote = "gauche" | "droite";

const ETIQUETTE: Record<Cote, string> = { gauche: "Réalisation réelle", droite: "Futur imaginé" };

/** Identifiant du titre d'une page (cible du focus après un ajout). */
export const idTitrePage = (slug: string) => `carnet-titre-${slug}`;

/** Vignette : pictogramme de la pièce dans un cadre blanc, retenu par une pince de laiton, titre imprimé dans la marge. */
function Vignette({ piece, fantome = false }: { piece: Piece; fantome?: boolean }) {
  return (
    <figure className={`${styles.vignette} ${fantome ? styles.vignetteFantome : ""}`} aria-hidden={fantome || undefined}>
      {!fantome && <PinceLaiton className={styles.pince} />}
      <div className={`${styles.cadre} ${fantome ? styles.cadreFantome : ""}`}>
        <PieceThumb slug={piece.slug} className={styles.dessin} />
        <figcaption className={styles.titrePiece}>{typo(piece.titreCourt)}</figcaption>
      </div>
    </figure>
  );
}

function LieuAnnee({ piece }: { piece: Piece }) {
  return (
    <p className={styles.lieu}>
      {typo(piece.lieu)}&nbsp;·&nbsp;<time dateTime={String(piece.annee)}>{piece.annee}</time>
    </p>
  );
}

function LienFiche({ piece }: { piece: Piece }) {
  return (
    <Link className={styles.lien} href={lienPiece(piece.slug, "carnet")} aria-label={`Voir la fiche : ${piece.titre}`}>
      Voir la fiche
      <Icon name="arrow-right" size={18} />
    </Link>
  );
}

/**
 * Une page du carnet : la réalisation réelle (gauche) ou le futur imaginé (droite).
 * Si la pièce n'est pas gardée, un emplacement fantôme invite à compléter la paire.
 * La page de droite porte les réflexions de la double page.
 */
export function PageCarnet({
  cote,
  double,
  reflexion,
  onReflexion,
  onAjouter,
  figee = false,
}: {
  cote: Cote;
  double: DoublePageCarnet;
  reflexion: string;
  onReflexion: (texte: string) => void;
  onAjouter: (slug: string) => void;
  /** Réplique visuelle (face de la feuille qui tourne) : ni focus, ni lecture d'écran. */
  figee?: boolean;
}) {
  // La page de gauche représente toujours la réalisation réelle, celle de droite le futur imaginé.
  // Si cette pièce n'est pas gardée, la page devient un emplacement fantôme : « Associer : … ».
  const piece = cote === "gauche" ? double.historique : double.imagine;
  const garde = cote === "gauche" ? double.gardeHistorique : double.gardeImagine;
  const libelle = typo(piece.libelleCarnet);
  // Une réplique (face de la feuille qui tourne, mesure de hauteur) n'est qu'une image : ni article, ni titre, ni id.
  const Racine = figee ? "div" : "article";
  const Titre = figee ? "p" : "h2";
  const idTitre = (slug: string) => (figee ? undefined : idTitrePage(slug));

  return (
    <Racine
      className={`${styles.page} ${styles[cote]} on-paper`}
      data-cote={cote}
      data-etat={garde ? "gardee" : "a-completer"}
      aria-label={figee ? undefined : `${ETIQUETTE[cote]} : ${garde ? libelle : `à associer, ${libelle}`}`}
      aria-hidden={figee || undefined}
      inert={figee || undefined}
    >
      <header className={styles.entete}>
        <span className={styles.etiquette}>{ETIQUETTE[cote]}</span>
      </header>
      {cote === "droite" && <TamponAnnee className={styles.tampon} />}

      {garde ? (
        <>
          <Vignette piece={piece} />
          <div className={styles.legende}>
            <Titre className={styles.libelle} id={idTitre(piece.slug)} tabIndex={figee ? undefined : -1}>
              {libelle}
            </Titre>
            <LieuAnnee piece={piece} />
            {/* Statut et lien vers la fiche sur une seule ligne, des deux côtés (la place est comptée) */}
            <div className={styles.statutLigne}>
              <StatusChip statut={piece.statut} />
              <LienFiche piece={piece} />
            </div>
            {cote === "gauche" && <p className={styles.evenement}>{typo(piece.evenement)}</p>}
            {cote === "gauche" && piece.noteDate && <p className={styles.note}>{typo(piece.noteDate)}</p>}
          </div>
          {/* Page de gauche : la source, en note de bas de page, comme dans un carnet de terrain */}
          {cote === "gauche" && piece.source && (
            <p className={styles.noteSource}>
              <a className={styles.source} href={piece.source.url} target="_blank" rel="noopener noreferrer">
                <span className={styles.sourceOrganisme}>Source&nbsp;: {typo(piece.source.organisme)}</span>
                <span className={styles.sourceTitre}> — {piece.source.titre}</span>
                <Icon name="arrow-up-right" size={18} />
                <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
              </a>
            </p>
          )}
        </>
      ) : (
        <>
          <Vignette piece={piece} fantome />
          <div className={styles.legende}>
            <Titre className={`${styles.libelle} ${styles.libelleFantome}`} id={idTitre(piece.slug)} tabIndex={figee ? undefined : -1}>
              Associer&nbsp;: {libelle}
            </Titre>
            <LieuAnnee piece={piece} />
            <div className={styles.statutLigne}>
              <StatusChip statut={piece.statut} />
            </div>
            {/* À droite la place est comptée (réflexions) : la phrase reste dite aux lecteurs d'écran, sans prendre de ligne */}
            <p className={cote === "gauche" ? styles.evenement : "sr-only"}>
              {cote === "gauche"
                ? "Cette double page attend sa réalisation réelle."
                : "Cette double page attend son futur imaginé."}
            </p>
          </div>
          <div className={styles.liens}>
            <button
              type="button"
              className="btn btn--on-paper"
              onClick={() => onAjouter(piece.slug)}
              aria-label={`Ajouter à mon carnet : ${libelle}`}
              data-ajouter={figee ? undefined : piece.slug}
            >
              <Icon name="bookmark" size={18} />
              Ajouter à mon carnet
            </button>
          </div>
        </>
      )}

      {cote === "droite" && (
        <div className={styles.reflexions}>
          <ChampPapier
            id={`reflexion-${double.cle}`}
            label="Mes réflexions"
            valeur={reflexion}
            onChange={onReflexion}
            placeholder="Ce que cette double page m’inspire…"
            aide="Écrivez ce que cette double page vous inspire. Votre texte est enregistré automatiquement sur cet appareil."
            figee={figee}
          />
        </div>
      )}
    </Racine>
  );
}

/** Squelette d'une page, affiché avant la lecture du carnet sur l'appareil (jamais d'état vide par erreur). */
export function PageSquelette({ cote }: { cote: Cote }) {
  return (
    <div className={`${styles.page} ${styles[cote]} ${styles.squelette} on-paper`} aria-hidden="true">
      <div className={styles.squeletteTete} />
      <div className={styles.squeletteVignette} />
      <div className={styles.squeletteLigne} style={{ width: "62%" }} />
      <div className={styles.squeletteLigne} style={{ width: "46%" }} />
      <div className={styles.squeletteLigne} style={{ width: "30%" }} />
    </div>
  );
}
