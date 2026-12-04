import type { Embleme } from "@/data/musee";
import { EMBLEMES_SVG } from "./emblemes";

/** Emblème au trait (le même tracé que la gravure des cristaux). Décoratif : le texte voisin porte le sens. */
export function EmblemeSvg({ nom, className }: { nom: Embleme; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {EMBLEMES_SVG[nom].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
