"use client";

import { useSyncExternalStore } from "react";
import { PieceThumb } from "@/components/ui/PieceThumb";

const subscribe = () => () => {};

/**
 * PieceThumb « à l'épreuve du rendu serveur » : l'image n'est insérée qu'une fois la page hydratée.
 * Sinon, un fichier absent (/pieces/<slug>.webp en 404) échoue avant que React ne puisse réagir,
 * et l'image cassée remplace le repli élégant. Avant l'hydratation : un cadre uni, de même taille.
 */
export function SafeThumb({ slug, className, alt }: { slug: string; className?: string; alt?: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  if (!hydrated) return <div className={className} aria-hidden="true" style={{ background: "var(--night-800)" }} />;
  return <PieceThumb slug={slug} className={className} alt={alt} />;
}
