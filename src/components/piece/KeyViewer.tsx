"use client";

import { IMAGES } from "@/data/story";

/**
 * ⚠️ STUB provisoire (lead) — sera REMPLACÉ par l'agent « clé ».
 * Contrat : export par défaut, prop { className?: string }. Composant AUTONOME : 3D + barre de commandes
 * + loupe + détails cliquables + légendes (tout ce qui concerne la clé est dedans).
 */
export default function KeyViewer({ className }: { className?: string; compact?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={IMAGES.cle.src} alt={IMAGES.cle.alt} width={IMAGES.cle.width} height={IMAGES.cle.height} style={{ width: "100%", height: "auto" }} />
  );
}
