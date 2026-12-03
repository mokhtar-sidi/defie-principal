import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { getSalle, lienPiece, type Piece } from "@/data/collection";
import type { Origine } from "@/lib/navigation";
import { typo } from "./typo";
import { voisinesDeSalle } from "./voisines";
import styles from "./PieceNav.module.css";

/**
 * « Sortir » : retour contextuel (salle, plan, visite guidée, carnet…), toujours visible (collant).
 * Le bloc encre dit l'action ; le libellé dit où l'on revient.
 */
export function Sortir({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={styles.exit}>
      <span className={styles.exitBlock}>
        <Icon name="close" size={16} />
        Sortir
      </span>
      <span className={styles.exitLabel}>
        <span className="sr-only">&nbsp;: </span>
        {label}
      </span>
    </Link>
  );
}

/**
 * Précédent / Suivant : chaque bouton porte le titre de la pièce voisine (ordre de la salle, on reboucle
 * du dernier au premier) et conserve l'origine de la visite (?from=).
 */
export function Pager({ piece, from }: { piece: Piece; from?: Origine }) {
  const salle = getSalle(piece.salle);
  const { precedente, suivante } = voisinesDeSalle(piece);
  if (!precedente || !suivante) return null;

  return (
    <nav className={styles.pager} aria-label={`Autres pièces de la salle ${salle?.nom ?? ""}`.trim()}>
      <Link href={lienPiece(precedente.slug, from)} rel="prev" className={`${styles.pageLink} ${styles.prev}`}>
        <span className={styles.pageLabel}>
          <Icon name="arrow-left" size={16} />
          Précédent
        </span>
        <span className={styles.pageTitle}>{typo(precedente.titre)}</span>
        <span className={styles.pageYear}>{precedente.annee}</span>
      </Link>
      <Link href={lienPiece(suivante.slug, from)} rel="next" className={`${styles.pageLink} ${styles.next}`}>
        <span className={styles.pageLabel}>
          Suivant
          <Icon name="arrow-right" size={16} />
        </span>
        <span className={styles.pageTitle}>{typo(suivante.titre)}</span>
        <span className={styles.pageYear}>{suivante.annee}</span>
      </Link>
    </nav>
  );
}
