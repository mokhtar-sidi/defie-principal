import type { Metadata } from "next";
import { PlanExperience } from "@/components/plan/PlanExperience";

export const metadata: Metadata = {
  title: "Plan du musée",
  description: "Maquette 3D du musée : choisissez une salle — Numérique et IA, Espace et univers, Santé et vivant ou Énergie et planète — ou commencez la visite guidée.",
};

export default function Page() {
  return <PlanExperience />;
}
