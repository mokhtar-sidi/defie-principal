import type { Statut } from "@/data/collection";
import { MENTION_SCENARIO } from "@/data/story";
import { Icon } from "./Icon";

/**
 * Statut d'une pièce, en texte : « Histoire documentée » (réussite réelle, sourcée) ou « Scénario imaginé ».
 * Le texte porte l'information (jamais la couleur seule). Pastille de texte : ne pas la poser sur une image.
 */
export function StatusChip({ statut, className }: { statut: Statut; className?: string }) {
  const doc = statut === "documente";
  return (
    <span className={["chip", doc ? "chip--doc" : "chip--imag", className].filter(Boolean).join(" ")}>
      <Icon name={doc ? "landmark" : "sparkle"} size={14} />
      {doc ? "Histoire documentée" : MENTION_SCENARIO}
    </span>
  );
}
