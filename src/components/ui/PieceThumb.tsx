"use client";

import { useState } from "react";
import { PIECE_CLE, getPiece, getSalle } from "@/data/collection";
import { Icon } from "./Icon";

/**
 * Vignette d'une pièce. Convention : `/pieces/<slug>.webp` (rendus générés depuis les modèles 3D, 1280×960 ;
 * la clé utilise la photographie `/images/cle.jpg`). Si l'image est absente, repli élégant (teinte de la salle + année),
 * jamais d'image cassée. Décorative par défaut (alt vide) : le titre est déjà dans le texte voisin.
 *   <PieceThumb slug="cable-ace-nouakchott-2012" className={styles.thumb} />
 */
export function PieceThumb({ slug, className, alt = "" }: { slug: string; className?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  const piece = getPiece(slug);
  const salle = piece ? getSalle(piece.salle) : undefined;
  const src = slug === PIECE_CLE ? "/images/cle.jpg" : `/pieces/${slug}.webp`;

  if (failed || !piece) {
    return (
      <div
        className={className}
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={{
          display: "grid",
          placeItems: "center",
          alignContent: "center",
          gap: "0.4rem",
          background: `radial-gradient(120% 90% at 50% 20%, ${salle?.teinte ?? "#c79d48"}55, #14141b 70%)`,
          color: "var(--ivory)",
          textAlign: "center",
        }}
      >
        <Icon name={salle?.icone ?? "sparkle"} size={28} />
        <span style={{ fontFamily: "var(--font-serif)", fontSize: "1.6rem", lineHeight: 1 }}>{piece?.annee}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} style={{ objectFit: "cover" }} />;
}
