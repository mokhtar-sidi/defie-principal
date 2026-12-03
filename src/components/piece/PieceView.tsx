import type { CSSProperties } from "react";
import { getSalle, type Piece } from "@/data/collection";
import type { Origine } from "@/lib/navigation";
import Backdrop from "./Backdrop";
import { Cartel } from "./Cartel";
import { retourFiche } from "./origine";
import { Pager, Sortir } from "./PieceNav";
import { PieceStage } from "./PieceStage";
import { SameRoom } from "./SameRoom";
import styles from "./PieceView.module.css";

/**
 * Fiche d'une pièce : objet à gauche (collant sur ordinateur), cartel à droite ; empilés sur téléphone.
 * Le bouton « Sortir » reste visible pendant le défilement ; Précédent / Suivant en bas du cartel.
 */
export function PieceView({ piece, from }: { piece: Piece; from?: Origine }) {
  const salle = getSalle(piece.salle);
  const retour = retourFiche(from, piece);

  return (
    <div className={styles.page} style={{ "--tint": salle?.teinte ?? "#c79d48" } as CSSProperties}>
      <Backdrop />
      <div className={styles.hero}>
        <div className={styles.grid}>
          <div className={styles.exitWrap}>
            <Sortir href={retour.href} label={retour.label} />
          </div>
          <PieceStage piece={piece} />
          <div className={styles.side}>
            <Cartel piece={piece} from={from} />
            <Pager piece={piece} from={from} />
          </div>
        </div>
      </div>
      <SameRoom piece={piece} from={from} />
    </div>
  );
}
