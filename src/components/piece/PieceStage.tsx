import { PIECE_CLE, type Piece } from "@/data/collection";
import GenericViewer from "./GenericViewer";
import KeyViewer from "./KeyViewer";
import styles from "./PieceView.module.css";

/**
 * L'objet, à gauche : la clé a son visualiseur autonome (KeyViewer, agent « clé ») ;
 * les 11 autres pièces passent par GenericViewer (modèle du registre sur un socle rond).
 */
export function PieceStage({ piece }: { piece: Piece }) {
  return (
    <section className={styles.stage} aria-label={`Observer la pièce : ${piece.titreCourt}`}>
      {piece.slug === PIECE_CLE ? (
        <div className={styles.keyFrame}>
          <KeyViewer />
        </div>
      ) : (
        <GenericViewer slug={piece.slug} />
      )}
    </section>
  );
}
