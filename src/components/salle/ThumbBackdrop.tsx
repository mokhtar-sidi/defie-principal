/**
 * Fond de vignette : teinte de la salle, icône et année. Posé SOUS une <PieceThumb> : tant que le rendu
 * `/pieces/<slug>.webp` n'existe pas (ou ne charge pas), la vignette ne reste jamais vide ni cassée.
 * Décoratif (aria-hidden) : le titre et la date sont dans le texte voisin.
 */
import { Icon } from "@/components/ui/Icon";
import { getSalle, type Piece } from "@/data/collection";

export function ThumbBackdrop({ piece }: { piece: Piece }) {
  const salle = getSalle(piece.salle);
  const teinte = salle?.teinte ?? "#c79d48";
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        display: "grid",
        placeItems: "center",
        alignContent: "center",
        gap: "0.5rem",
        background: `radial-gradient(120% 90% at 50% 18%, color-mix(in srgb, ${teinte} 42%, transparent), #14141b 72%)`,
        color: "var(--ivory)",
        textAlign: "center",
      }}
    >
      <Icon name={salle?.icone ?? "sparkle"} size={30} />
      <span style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.7rem, 3vw, 2.3rem)", lineHeight: 1 }}>{piece.annee}</span>
    </div>
  );
}
