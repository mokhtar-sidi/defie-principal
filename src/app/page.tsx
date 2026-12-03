import type { Metadata } from "next";
import { HomeExperience } from "@/components/home/HomeExperience";
import { NB_IMAGINEES, NB_REELLES, SALLES } from "@/data/collection";
import { PERIODE_MUSEE, TITRE_MUSEE } from "@/data/story";

/** Description construite depuis les données : aucun chiffre ni nom de salle écrit en dur. */
const DESCRIPTION = `${TITRE_MUSEE.replace(/'/g, "’")} (${PERIODE_MUSEE}) : ${NB_REELLES} réussites réelles de 2006 à aujourd’hui et ${NB_IMAGINEES} scénarios imaginés jusqu’en 2046, dans ${SALLES.length} salles (${SALLES.map((s) => s.nom).join(", ")}). Suivez la visite guidée ou explorez la maquette du musée.`;

export const metadata: Metadata = {
  description: DESCRIPTION,
};

export default function Page() {
  return <HomeExperience />;
}
