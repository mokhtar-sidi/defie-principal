"use client";

/**
 * Image légère de la salle (mode léger, WebGL absent, chargement) : les pièces en rangée, chacune dans
 * sa niche en arc, avec sa plaque de laiton. La rangée glisse vers la pièce sélectionnée, comme le regard en 3D.
 * Décorative : la liste des pièces, le cartel et les actions vivent dans le DOM de l'écran.
 */
import type { CSSProperties } from "react";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { ThumbBackdrop } from "./ThumbBackdrop";
import type { SceneItem } from "./SalleScene";
import styles from "./SalleScreen.module.css";

export function SallePoster({
  items,
  shown,
  selected,
  onSelect,
}: {
  items: SceneItem[];
  shown: boolean[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className={styles.poster} aria-hidden="true">
      <div className={styles.posterWall} />
      <div className={styles.posterRow} style={{ "--sel": selected } as CSSProperties}>
        {items.map(({ piece }, i) => (
          <figure
            key={piece.slug}
            className={styles.niche}
            data-selected={i === selected}
            data-out={!shown[i]}
            role="presentation"
            onClick={() => shown[i] && onSelect(i)}
          >
            <div className={styles.nicheFrame}>
              <ThumbBackdrop piece={piece} />
              <PieceThumb slug={piece.slug} className={styles.nicheImg} />
            </div>
            <figcaption className={styles.nichePlate}>
              <span>{piece.annee}</span>
              {piece.titreCourt}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className={styles.posterFloor} />
    </div>
  );
}
