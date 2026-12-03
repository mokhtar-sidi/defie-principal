import type { Metadata } from "next";
import { Suspense } from "react";
import VisiteClient from "@/components/visite/VisiteClient";
import { VisiteSqueleton } from "@/components/visite/VisiteSqueleton";
import { ETAPES, INTRO_VISITE, TITRE_VISITE } from "@/data/visite";

export const metadata: Metadata = {
  title: `Visite guidée — ${TITRE_VISITE}`,
  description: `${INTRO_VISITE} ${ETAPES.map((e) => e.nom).join(", ")}. L’histoire documentée et le récit imaginé sont toujours distingués.`,
};

/** Écran 7 — la visite guidée. L'étape courante est dans l'URL (?etape=1..4) : `useSearchParams` demande un <Suspense>. */
export default function Page() {
  return (
    <Suspense fallback={<VisiteSqueleton />}>
      <VisiteClient />
    </Suspense>
  );
}
