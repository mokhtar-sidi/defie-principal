import type { Metadata } from "next";
import CarnetPage from "@/components/carnet/CarnetPage";

export const metadata: Metadata = {
  title: "Mon carnet de visite",
  description:
    "Votre carnet de visite : les pièces gardées pendant la visite, une réalisation historique face à un futur imaginé sur chaque double page, vos réflexions, enregistrées sur cet appareil.",
};

export default function Page() {
  return <CarnetPage />;
}
