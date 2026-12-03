import type { Metadata } from "next";
import { SouvenirExperience } from "@/components/souvenir/SouvenirExperience";

export const metadata: Metadata = {
  title: "Souvenir de 2046 : la Terre se lève",
  description:
    "Retrouvez le souvenir de la base permanente du pôle Sud de la Lune, en 2046 : des panneaux sur les crêtes, la glace du cratère changée en eau et en air, des modules habités sous la Terre qui se lève. Scénario imaginé, né de Chandrayaan-3 (2023).",
};

export default function Page() {
  return <SouvenirExperience />;
}
