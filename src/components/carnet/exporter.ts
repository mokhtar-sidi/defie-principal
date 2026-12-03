import type { Piece } from "@/data/collection";
import type { DoublePageCarnet } from "./doublesPages";
import { apostrophes as a } from "./typo";

export const NOM_FICHIER = "mon-carnet-de-visite.md";

const JOURS_MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function dateFr(d: Date): string {
  return `${d.getDate()} ${JOURS_MOIS[d.getMonth()]} ${d.getFullYear()}`;
}

function citer(texte: string): string {
  return texte
    .trim()
    .split(/\r?\n/)
    .map((ligne) => (ligne.trim() ? `> ${ligne.trim()}` : ">"))
    .join("\n");
}

function blocPiece(role: string, piece: Piece, libelle: string): string[] {
  const lignes: string[] = [`### ${role} : ${a(libelle)}`, ""];
  lignes.push(`- **Pièce** : ${a(piece.titre)}`);
  lignes.push(`- **Lieu et année** : ${a(piece.lieu)} · ${piece.annee}`);
  lignes.push(
    `- **Statut** : ${piece.statut === "documente" ? "Histoire documentée" : "Scénario imaginé (ce récit est inventé : rien de tout cela n’a eu lieu)"}`,
  );
  lignes.push(`- **Événement** : ${a(piece.evenement)}`);
  if (piece.noteDate) lignes.push(`- **À propos de la date** : ${a(piece.noteDate)}`);
  if (piece.source) lignes.push(`- **Source** : ${a(piece.source.organisme)}, « ${piece.source.titre} » — ${piece.source.url}`);
  lignes.push("");
  return lignes;
}

function blocAbsent(role: string, piece: Piece): string[] {
  return [
    `### ${role} : à associer`,
    "",
    `_Pas encore gardé dans le carnet. À associer : ${a(piece.libelleCarnet)} (${a(piece.titreCourt)})._`,
    "",
  ];
}

/** Contenu Markdown du carnet : pièces, légendes, réflexions et mot de la fin.
 *  `reflexion` reçoit la `cleReflexion` de chaque double page (la réflexion reste attachée à sa double page). */
export function composerMarkdown({
  doubles,
  reflexion,
  motFinal,
  date = new Date(),
}: {
  doubles: DoublePageCarnet[];
  reflexion: (cleReflexion: string) => string;
  motFinal: string;
  date?: Date;
}): string {
  // Pièces distinctes : un même futur peut figurer sur plusieurs doubles pages
  const gardees = new Set<string>();
  doubles.forEach((d) => {
    if (d.gardeHistorique) gardees.add(d.historique.slug);
    if (d.gardeImagine) gardees.add(d.imagine.slug);
  });
  const total = gardees.size;
  const l: string[] = [
    "# Mon carnet de visite",
    "",
    "**Mémoires de 2046** — Le musée des réussites de l’Humanité, 2006 → 2046 · Équipe 404, Nuit de l’Info 2026.",
    "",
    `Carnet enregistré le ${dateFr(date)} · ${total} pièce${total > 1 ? "s" : ""} gardée${total > 1 ? "s" : ""} · ${doubles.length} double${doubles.length > 1 ? "s" : ""} page${doubles.length > 1 ? "s" : ""}.`,
    "",
  ];

  doubles.forEach((d, i) => {
    l.push("---", "", `## Double page ${i + 1} sur ${doubles.length} — ${a(d.historique.libelleCarnet)} ↔ ${a(d.imagine.libelleCarnet)}`, "");
    l.push(...(d.gardeHistorique ? blocPiece("Réalisation réelle", d.historique, d.historique.libelleCarnet) : blocAbsent("Réalisation réelle", d.historique)));
    l.push(...(d.gardeImagine ? blocPiece("Futur imaginé", d.imagine, d.imagine.libelleCarnet) : blocAbsent("Futur imaginé", d.imagine)));
    const texte = reflexion(d.cleReflexion).trim();
    l.push("### Mes réflexions", "");
    l.push(texte ? citer(texte) : "_Pas encore de réflexion pour cette double page._", "");
  });

  l.push("---", "", "## Un mot pour la fin", "");
  l.push(motFinal.trim() ? citer(motFinal) : "_Pas de mot pour la fin._", "");
  l.push(
    "---",
    "",
    "_Ce fichier a été créé sur votre appareil : rien n’a été envoyé. Les récits de 2028 à 2046 sont imaginés ; chaque réalisation réelle renvoie à sa source._",
    "",
  );
  return l.join("\n");
}

/** Déclenche le téléchargement d'un fichier texte (Blob + lien temporaire). */
export function telecharger(nom: string, contenu: string, type = "text/markdown;charset=utf-8"): void {
  const blob = new Blob([contenu], { type });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  lien.rel = "noopener";
  lien.style.display = "none";
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
