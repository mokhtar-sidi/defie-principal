import { getSalle, type Piece } from "@/data/collection";

/** Origines possibles d'une visite de fiche : ?from=salle|chronologie|visite|plan|carnet|souvenir|accueil */
export type Origine = "salle" | "chronologie" | "visite" | "plan" | "carnet" | "souvenir" | "accueil";

/** Lien de retour d'une fiche : par défaut, la salle d'origine de la pièce. */
export function lienRetour(origine: string | undefined, piece: Piece): { href: string; label: string } {
  switch (origine as Origine | undefined) {
    case "chronologie":
      return { href: "/chronologie", label: "Retour à la chronologie" };
    case "visite":
      return { href: "/visite", label: "Retour à la visite guidée" };
    case "plan":
      return { href: "/plan", label: "Retour au plan du musée" };
    case "carnet":
      return { href: "/carnet", label: "Retour à mon carnet" };
    case "souvenir":
      return { href: "/souvenir", label: "Retour au souvenir" };
    case "accueil":
      return { href: "/", label: "Retour à l'accueil" };
    default: {
      const salle = getSalle(piece.salle);
      return { href: `/salle/${piece.salle}`, label: `Retour à la ${salle?.titre ?? "salle"}`.replace("la Salle", "la salle") };
    }
  }
}
