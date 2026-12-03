import type { Statut } from "@/data/collection";
import { Icon } from "./Icon";

/** Statut d'une pièce. Le texte porte l'information (jamais la couleur seule). */
export function StatusChip({ statut, className }: { statut: Statut; className?: string }) {
  const doc = statut === "documente";
  return (
    <span className={["chip", doc ? "chip--doc" : "chip--imag", className].filter(Boolean).join(" ")}>
      <Icon name={doc ? "landmark" : "sparkle"} size={14} />
      {doc ? "Histoire documentée" : "Scénario imaginé"}
    </span>
  );
}
