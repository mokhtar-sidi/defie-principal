import type { Metadata } from "next";
import { Suspense } from "react";
import VisiteClient from "@/components/visite/VisiteClient";
import { VisiteSqueleton } from "@/components/visite/VisiteSqueleton";

export const metadata: Metadata = {
  title: "Visite guidée — Sur les traces de la clé",
  description:
    "Quatre étapes, environ trois minutes, pour suivre l'histoire d'une clé : la gardienne de Nouakchott en 2046, la clé de la salle de lecture, la centrale solaire de 2013 et la salle éclairée. Récit imaginé et histoire documentée sont toujours distingués.",
};

/** Écran 7 — la visite guidée. L'étape courante est dans l'URL (?etape=1..4) : `useSearchParams` demande un <Suspense>. */
export default function Page() {
  return (
    <Suspense fallback={<VisiteSqueleton />}>
      <VisiteClient />
    </Suspense>
  );
}
