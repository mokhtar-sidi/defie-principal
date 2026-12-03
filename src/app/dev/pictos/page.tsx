import { PIECES, SALLES, piecesDeSalle } from "@/data/collection";
import { getPicto } from "@/data/pictos";
import { Picto } from "@/components/ui/Picto";
import { PieceThumb } from "@/components/ui/PieceThumb";

export const metadata = { title: "Pictogrammes — galerie de contrôle", robots: { index: false } };

/** Galerie de contrôle des 50 pictogrammes (outil d'équipe) : grand, petit, sur fond clair et en vignette. */
export default function PictosPage() {
  const manquants = PIECES.filter((p) => !getPicto(p.slug)).map((p) => p.slug);
  return (
    <main style={{ padding: "24px clamp(16px, 3vw, 40px) 64px", background: "#f3ebd8", color: "#14141b", minHeight: "100svh" }}>
      <h1 style={{ fontFamily: "var(--font-serif)", margin: "0 0 4px" }}>Pictogrammes des 50 pièces</h1>
      <p style={{ margin: "0 0 24px" }} id="bilan">
        {PIECES.length - manquants.length} / {PIECES.length} dessinés
        {manquants.length ? ` · manquants : ${manquants.join(", ")}` : ""}
      </p>
      {SALLES.map((s) => (
        <section key={s.slug} style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: "1rem", letterSpacing: ".12em", textTransform: "uppercase", borderBottom: `3px solid ${s.teinte}`, paddingBottom: 6 }}>
            {s.numero} · {s.nom}
          </h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 14 }}>
            {piecesDeSalle(s.slug).map((p) => (
              <li key={p.slug} data-slug={p.slug} style={{ display: "grid", gap: 6, justifyItems: "center", textAlign: "center", fontSize: 12 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "end", color: p.statut === "imagine" ? "#4a4f9a" : "#14141b" }}>
                  <Picto slug={p.slug} size={96} />
                  <Picto slug={p.slug} size={28} />
                </div>
                <PieceThumb slug={p.slug} className="" />
                <strong>{p.titreCourt}</strong>
                <code>{p.slug}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
