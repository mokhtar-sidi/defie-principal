import type { Metadata } from "next";
import { Chronologie } from "@/components/chronologie/Chronologie";
import { CHARNIERE, DEBUT_APRES, DEBUT_AVANT, ENTREES, FIN_APRES, FIN_AVANT } from "@/components/chronologie/donnees";

export const metadata: Metadata = {
  title: "Chronologie, de 2006 à 2046",
  description: `${ENTREES.length} réussites entre histoire documentée (${DEBUT_AVANT}–${FIN_AVANT}) et futurs imaginés (${DEBUT_APRES}–${FIN_APRES}), avec ${CHARNIERE} pour charnière. Filtrez par salle et ouvrez chaque fiche.`,
};

export default function Page() {
  return <Chronologie />;
}
