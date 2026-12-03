"use client";

import { useState } from "react";
import { useCarnet } from "@/lib/carnet";
import { Icon } from "./Icon";

/**
 * « Garder dans mon carnet » — bascule la pièce dans le carnet (persistant, localStorage).
 * Toutes les fiches de pièces proposent ce bouton. L'état est porté par aria-pressed.
 *   <SaveToNotebook slug={p.slug} />
 *   <SaveToNotebook slug={PIECE_SOUVENIR} label="Garder ce souvenir dans mon carnet" />
 */
export function SaveToNotebook({
  slug,
  className = "btn btn--ghost",
  onPaper = false,
  label = "Garder dans mon carnet",
  savedLabel = "Dans mon carnet",
}: {
  slug: string;
  className?: string;
  /** true si le bouton est posé sur un fond papier (cartel). */
  onPaper?: boolean;
  /** Intitulé tant que la pièce n'est pas gardée (défaut : « Garder dans mon carnet »). */
  label?: string;
  /** Intitulé une fois la pièce gardée (défaut : « Dans mon carnet »). */
  savedLabel?: string;
}) {
  const carnet = useCarnet();
  const saved = carnet.ready && carnet.has(slug);
  // Annonce vocale seulement après un clic (pas au chargement d'une pièce déjà gardée)
  const [annonce, setAnnonce] = useState("");
  return (
    <>
      <button
        type="button"
        className={[className, onPaper ? "btn--on-paper" : ""].filter(Boolean).join(" ")}
        aria-pressed={saved}
        onClick={() => {
          carnet.toggle(slug);
          setAnnonce(saved ? "Pièce retirée du carnet." : "Pièce ajoutée au carnet.");
        }}
      >
        <Icon name={saved ? "bookmark-fill" : "bookmark"} size={18} />
        {saved ? savedLabel : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {annonce}
      </span>
    </>
  );
}
