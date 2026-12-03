import type { Piece } from "@/data/collection";
import GenericViewer from "./GenericViewer";
import styles from "./PieceView.module.css";

/**
 * L'objet, à gauche : les 50 pièces passent par le même visualiseur (modèle du registre sur un socle rond).
 * Pas de cas particulier : le registre fournit toujours un modèle (relief du pictogramme ou modèle sur mesure).
 */
export function PieceStage({ piece }: { piece: Piece }) {
  return (
    <section className={styles.stage} aria-label={`Observer la pièce : ${piece.titreCourt}`}>
      <GenericViewer slug={piece.slug} />
    </section>
  );
}
