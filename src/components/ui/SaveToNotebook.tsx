"use client";

import { useCarnet } from "@/lib/carnet";
import { Icon } from "./Icon";

/**
 * « Garder dans mon carnet » — bascule la pièce dans le carnet (persistant, localStorage).
 * Toutes les fiches de pièces proposent ce bouton.
 */
export function SaveToNotebook({
  slug,
  className = "btn btn--ghost",
  onPaper = false,
}: {
  slug: string;
  className?: string;
  /** true si le bouton est posé sur un fond papier (cartel). */
  onPaper?: boolean;
}) {
  const carnet = useCarnet();
  const saved = carnet.ready && carnet.has(slug);
  return (
    <>
      <button
        type="button"
        className={[className, onPaper ? "btn--on-paper" : ""].filter(Boolean).join(" ")}
        aria-pressed={saved}
        onClick={() => carnet.toggle(slug)}
      >
        <Icon name={saved ? "bookmark-fill" : "bookmark"} size={18} />
        {saved ? "Dans mon carnet" : "Garder dans mon carnet"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {saved ? "Pièce ajoutée au carnet." : ""}
      </span>
    </>
  );
}
