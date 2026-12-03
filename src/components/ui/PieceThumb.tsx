import { getPiece, getSalle } from "@/data/collection";
import { Picto } from "./Picto";

/**
 * Vignette d'une pièce : son pictogramme (dessin simplifié, jamais de photo) sur la teinte de sa salle,
 * avec l'année. Les pièces imaginées ont un liseré pointillé. Décorative par défaut (alt vide) :
 * le titre est déjà dans le texte voisin.
 * Réglages sans !important, depuis la classe du parent : --thumb-pad, --thumb-gap, --thumb-picto (largeur du dessin),
 * --thumb-annee (taille de l'année ; `none` via --thumb-annee-display pour la masquer).
 *   <PieceThumb slug="curiosity-2012" className={styles.thumb} />
 */
export function PieceThumb({ slug, className, alt = "" }: { slug: string; className?: string; alt?: string }) {
  const piece = getPiece(slug);
  const salle = piece ? getSalle(piece.salle) : undefined;
  const teinte = salle?.teinte ?? "#c79d48";
  const imagine = piece?.statut === "imagine";
  return (
    <div
      className={className}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      data-statut={piece?.statut}
      style={{
        display: "grid",
        placeItems: "center",
        alignContent: "center",
        gap: "var(--thumb-gap, 0.35rem)",
        padding: "var(--thumb-pad, 8%)",
        background: `radial-gradient(120% 90% at 50% 18%, ${teinte}66, #14141b 74%)`,
        color: "var(--ivory)",
        textAlign: "center",
        outline: imagine ? "1.5px dashed rgba(243, 235, 216, 0.55)" : undefined,
        outlineOffset: imagine ? "-7px" : undefined,
      }}
    >
      <Picto slug={slug} size={64} style={{ width: "var(--thumb-picto, 46%)", height: "auto", maxHeight: "60%" }} />
      <span style={{ fontFamily: "var(--font-serif)", fontSize: "var(--thumb-annee, 1.2rem)", lineHeight: 1, display: "var(--thumb-annee-display, inline)" }}>{piece?.annee}</span>
    </div>
  );
}
