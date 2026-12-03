import type { CSSProperties } from "react";
import { getPiece, getSalle } from "@/data/collection";
import { getPicto, PICTO_TRAIT, PICTO_VIEWBOX } from "@/data/pictos";
import { Icon } from "./Icon";

/**
 * Pictogramme d'une pièce (dessin simplifié 64 × 64, couleur = currentColor).
 * Décoratif par défaut (aria-hidden) ; passe `title` pour un nom accessible.
 * Tant que le dessin de la pièce n'existe pas, affiche l'icône de sa salle.
 *   <Picto slug="curiosity-2012" size={48} />
 */
export function Picto({
  slug,
  size = 48,
  className,
  style,
  title,
}: {
  slug: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  const p = getPicto(slug);
  if (!p) {
    const salle = getSalle(getPiece(slug)?.salle ?? "");
    return <Icon name={salle?.icone ?? "sparkle"} size={size} title={title} className={className} style={style} />;
  }
  return (
    <svg
      viewBox={PICTO_VIEWBOX}
      width={size}
      height={size}
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {p.pleins.map((d, i) => (
        <path key={`p${i}`} d={d} fill="currentColor" fillRule="evenodd" />
      ))}
      {p.traits?.map((d, i) => (
        <path
          key={`t${i}`}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={PICTO_TRAIT}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
