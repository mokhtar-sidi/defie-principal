import type { Metadata } from "next";
import { HomeExperience } from "@/components/home/HomeExperience";

export const metadata: Metadata = {
  description:
    "Le musée numérique des réussites humaines (2006-2046). Une gardienne, une clé, trois salles : suivez l’histoire de la clé ou explorez la maquette du musée. Les récits de 2027 à 2046 sont imaginés.",
};

export default function Page() {
  return <HomeExperience />;
}
