/**
 * Outil de développement (lead) : prévisualise une pièce 3D sur un socle, avec orbite.
 *   /dev/exhibit/<slug>                       → vue libre
 *   /dev/exhibit/<slug>?az=35&el=18&zoom=1    → angle imposé (azimut°, élévation°, zoom), pour captures
 *   /dev/exhibit/<slug>?bare=1                → sans socle, sans HUD
 *   /dev/exhibit/<slug>?hud=0                 → avec socle, sans légende (génération des vignettes)
 * Désactivé en production.
 */
import { notFound } from "next/navigation";
import { PIECES, getPiece } from "@/data/collection";
import ExhibitPreview from "./ExhibitPreview";

export function generateStaticParams() {
  return PIECES.map((p) => ({ slug: p.slug }));
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { slug } = await params;
  const q = await searchParams;
  const piece = getPiece(slug);
  if (!piece) notFound();
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "#0b0b0f" }}>
      <ExhibitPreview
        slug={slug}
        az={q.az ? Number(q.az) : undefined}
        el={q.el ? Number(q.el) : undefined}
        zoom={q.zoom ? Number(q.zoom) : undefined}
        bare={q.bare === "1"}
      />
      {q.bare !== "1" && q.hud !== "0" && (
        <p style={{ position: "absolute", left: 24, bottom: 18, color: "var(--text-dim)", fontSize: 14 }}>
          {piece.titreCourt} · {piece.annee} · {piece.tailleReelle}
        </p>
      )}
    </div>
  );
}
