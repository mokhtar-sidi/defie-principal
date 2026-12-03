import type { Metadata } from "next";
import { PlanExperience } from "@/components/plan/PlanExperience";

export const metadata: Metadata = {
  title: "Plan du musée",
  description: "Maquette 3D du musée : choisissez une salle — Énergie, Santé ou Communication — ou commencez par la pièce n° 1.",
};

export default function Page() {
  return <PlanExperience />;
}
