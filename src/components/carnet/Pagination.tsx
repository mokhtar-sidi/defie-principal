"use client";

import { Icon } from "@/components/ui/Icon";
import styles from "./Pagination.module.css";

/**
 * « Page précédente / Page suivante » + « Double page 1 sur 3 » (annoncé par aria-live).
 * Les boutons restent focalisables aux extrémités (aria-disabled) pour ne jamais perdre le focus clavier.
 */
export function Pagination({
  index,
  total,
  titre,
  onPrecedent,
  onSuivant,
}: {
  index: number;
  total: number;
  /** Les deux pages de la double page, pour l'annonce vocale. */
  titre: string;
  onPrecedent: () => void;
  onSuivant: () => void;
}) {
  const premier = index <= 0;
  const dernier = index >= total - 1;
  return (
    <nav className={styles.pagination} aria-label="Pages du carnet" data-carnet="pagination">
      <button
        type="button"
        className={`btn btn--ghost ${styles.bouton} ${styles.precedent}`}
        aria-disabled={premier}
        onClick={() => !premier && onPrecedent()}
        data-carnet="precedent"
      >
        <Icon name="arrow-left" size={18} />
        Page précédente
      </button>
      <p className={styles.position} role="status" aria-live="polite" aria-atomic="true" data-carnet="position">
        <span className={styles.numero}>
          Double page {index + 1} sur {total}
        </span>
        <span className="sr-only"> : {titre}</span>
      </p>
      <button
        type="button"
        className={`btn btn--ghost ${styles.bouton} ${styles.suivant}`}
        aria-disabled={dernier}
        onClick={() => !dernier && onSuivant()}
        data-carnet="suivant"
      >
        Page suivante
        <Icon name="arrow-right" size={18} />
      </button>
    </nav>
  );
}
