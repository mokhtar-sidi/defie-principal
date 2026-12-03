import type { ElementType, ReactNode } from "react";
import type { Piece } from "@/data/collection";
import { StatusChip } from "./StatusChip";

/**
 * Cartel de musée (fond papier, texte encre) : lieu · année, titre, statut, événement,
 * puis la note de date (pour une réussite imaginée : « Date indicative… »).
 * Les actions (boutons, liens) se passent en children.
 */
export function PieceCartel({
  piece,
  as: Heading = "h2",
  children,
  className,
  compact = false,
}: {
  piece: Piece;
  as?: ElementType;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <article className={["cartel", "on-paper", className].filter(Boolean).join(" ")}>
      <p className="cartel__meta">
        {piece.lieu} · <time dateTime={String(piece.annee)}>{piece.annee}</time>
      </p>
      <Heading className="cartel__title">{piece.titre}</Heading>
      <StatusChip statut={piece.statut} />
      {!compact && <p className="cartel__text">{piece.evenement}</p>}
      {!compact && piece.noteDate && <p className="cartel__note">{piece.noteDate}</p>}
      {children}
    </article>
  );
}
