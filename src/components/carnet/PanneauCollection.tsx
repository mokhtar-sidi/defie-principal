"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { StatusChip } from "@/components/ui/StatusChip";
import type { Piece } from "@/data/collection";
import { ChampPapier } from "./ChampPapier";
import { typo } from "./typo";
import styles from "./PanneauCollection.module.css";

export interface LigneCollection {
  slug: string;
  piece: Piece;
  /** Double page où cette pièce est « chez elle » (clic = l'ouvrir). */
  cleDouble: string;
}

/**
 * Panneau « Ma collection » : les pièces gardées (clic = sa double page), « Retirer » avec « Annuler »,
 * mot de la fin, téléchargement du carnet et retour au musée.
 */
export function PanneauCollection({
  pret,
  lignes,
  visibles,
  onAller,
  onRetirer,
  retire,
  onAnnuler,
  onSurvolAnnulation,
  motFinal,
  onMotFinal,
  onTelecharger,
  confirmation,
}: {
  pret: boolean;
  lignes: LigneCollection[];
  /** Slugs des pièces gardées visibles sur la double page affichée. */
  visibles: readonly string[];
  onAller: (cleDouble: string) => void;
  onRetirer: (slug: string) => void;
  retire: { titre: string } | null;
  onAnnuler: () => void;
  /** Suspend le décompte de l'annulation tant que le visiteur est dessus (souris ou clavier). */
  onSurvolAnnulation: (actif: boolean) => void;
  motFinal: string;
  onMotFinal: (texte: string) => void;
  onTelecharger: () => void;
  confirmation: string;
}) {
  const nb = lignes.length;
  return (
    <section className={styles.panneau} aria-labelledby="collection-titre" data-carnet="panneau" aria-busy={!pret}>
      <header className={styles.entete}>
        <Icon name="bookmark-fill" size={26} className={styles.icone} />
        <div className={styles.titres}>
          <h2 id="collection-titre" className={styles.titre} tabIndex={-1}>
            Ma collection
          </h2>
          <p className={styles.sousTitre}>Mes pièces enregistrées</p>
        </div>
        {pret && nb > 0 && (
          <span className={styles.compte} aria-label={`${nb} pièce${nb > 1 ? "s" : ""} gardée${nb > 1 ? "s" : ""}`}>
            {nb}
          </span>
        )}
      </header>

      {/* Annonce « Pièce retirée » + lien « Annuler » (la région existe toujours, pour être annoncée) */}
      <div
        className={styles.annulation}
        role="status"
        aria-live="polite"
        onMouseEnter={() => onSurvolAnnulation(true)}
        onMouseLeave={() => onSurvolAnnulation(false)}
        onFocus={() => onSurvolAnnulation(true)}
        onBlur={() => onSurvolAnnulation(false)}
        data-carnet="annulation"
      >
        {retire && (
          <p className={styles.retire}>
            <span>Pièce retirée&nbsp;: {typo(retire.titre)}.</span>
            <button type="button" className={styles.annuler} onClick={onAnnuler} data-carnet="annuler">
              Annuler
            </button>
          </p>
        )}
      </div>

      {!pret ? (
        <div className={styles.squelette} aria-hidden="true">
          <div />
          <div />
        </div>
      ) : nb === 0 ? (
        <div className={styles.placeholder}>
          <Icon name="bookmark" size={22} />
          <div>
            <p className={styles.placeholderTitre}>Aucune pièce gardée pour le moment.</p>
            <p className={styles.placeholderTexte}>Les pièces que vous gardez viennent se ranger ici.</p>
          </div>
        </div>
      ) : (
        <ul className={styles.liste} data-carnet="collection">
          {lignes.map(({ slug, piece, cleDouble }) => {
            const courante = visibles.includes(slug);
            return (
              <li key={slug} className={styles.ligne} data-courante={courante}>
                <button
                  type="button"
                  className={styles.aller}
                  onClick={() => onAller(cleDouble)}
                  aria-current={courante ? "true" : undefined}
                  data-ligne={slug}
                >
                  <PieceThumb slug={slug} className={styles.mini} />
                  <span className={styles.texte}>
                    <span className={styles.nom}>{typo(piece.titreCourt)}</span>
                    <span className={styles.meta}>
                      <time dateTime={String(piece.annee)}>{piece.annee}</time>
                      <StatusChip statut={piece.statut} className={styles.puce} />
                    </span>
                  </span>
                  <span className="sr-only">
                    {courante ? " — double page affichée" : " — ouvrir sa double page"}
                  </span>
                </button>
                <button
                  type="button"
                  className={styles.retirer}
                  onClick={() => onRetirer(slug)}
                  aria-label={`Retirer ${typo(piece.titreCourt)} du carnet`}
                  title="Retirer du carnet"
                  data-retirer={slug}
                >
                  <Icon name="trash" size={18} />
                  <span className={styles.retirerTexte} aria-hidden="true">
                    Retirer
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {pret && nb > 0 && (
        <div className={styles.fiche}>
          <ChampPapier
            id="mot-final"
            label="Un mot pour la fin"
            variante="fiche"
            valeur={motFinal}
            onChange={onMotFinal}
            placeholder="Un dernier mot pour clore ma visite…"
            aide="Ce mot ferme votre carnet. Il est enregistré automatiquement sur cet appareil et ajouté au fichier téléchargé."
          />
        </div>
      )}

      <div className={styles.actions}>
        {pret && nb > 0 && (
          <button type="button" className="btn btn--primary" onClick={onTelecharger} data-carnet="telecharger">
            <Icon name="download" size={18} />
            Télécharger mon carnet
          </button>
        )}
        <Link href="/plan" className="btn btn--ghost" data-carnet="retour">
          <Icon name="arrow-left" size={18} />
          Retour au musée
        </Link>
      </div>
      <p className={styles.confirmation} role="status" aria-live="polite">
        {confirmation}
      </p>
    </section>
  );
}
