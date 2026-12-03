import type { Metadata } from "next";
import { SouvenirExperience } from "@/components/souvenir/SouvenirExperience";

export const metadata: Metadata = {
  title: "Souvenir de 2046 : la lumière est restée",
  description:
    "Retrouvez le souvenir de la cour de l’école de Nouakchott, en 2046 : comment l’énergie du soleil, gardée dans une batterie, a éclairé les cahiers des élèves un soir de coupure. Scénario imaginé.",
};

export default function Page() {
  return <SouvenirExperience />;
}
