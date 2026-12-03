import type { Metadata } from "next";
import { Chronologie } from "@/components/chronologie/Chronologie";

export const metadata: Metadata = {
  title: "Chronologie, de 2006 à 2046",
  description:
    "Douze pièces entre histoire documentée (2006–2026) et futurs imaginés (2027–2046), avec 2026 pour charnière. Filtrez par salle et ouvrez chaque fiche.",
};

export default function Page() {
  return <Chronologie />;
}
