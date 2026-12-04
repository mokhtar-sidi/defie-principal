/**
 * Contrôle de src/data/exhibits.json (ou, avec --fusionner <dossier>, fusionne d'abord les fichiers d'ailes).
 * Refuse : aile incomplète (une pièce au moins par année 2006 → 2046), identifiant en double, statut incohérent
 * avec l'année, futur sans `basedOn`, réel avec `basedOn`, source qui n'est pas une adresse https, texte manquant
 * dans une langue, emblème ou modèle héros inconnu, nombre de héros hors de 6 à 8 par aile.
 * Avec --liens : vérifie aussi que chaque adresse répond (statut HTTP < 400).
 */
import fs from "node:fs";
import path from "node:path";

const FICHIER = "src/data/exhibits.json";
const AILES = ["sante", "technologie", "espace", "ia", "energie", "defense"];
const src = fs.readFileSync("src/data/musee.ts", "utf8");
const liste = (nom) => [...src.match(new RegExp(`export const ${nom} = \\[([\\s\\S]*?)\\] as const`))[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const EMBLEMES = new Set(liste("EMBLEMES"));
const HEROS = new Set(liste("HEROS"));

const i = process.argv.indexOf("--fusionner");
if (i > 0) {
  const dossier = process.argv[i + 1];
  const tout = AILES.flatMap((a) => JSON.parse(fs.readFileSync(path.join(dossier, `${a}.json`), "utf8")));
  fs.writeFileSync(FICHIER, JSON.stringify(tout, null, 2) + "\n");
  console.log(`fusion : ${tout.length} pièces → ${FICHIER}`);
}

const pieces = JSON.parse(fs.readFileSync(FICHIER, "utf8"));
const fautes = [];
const faute = (p, m) => fautes.push(`${p.id ?? "?"} : ${m}`);
const ids = new Set();
for (const p of pieces) {
  if (ids.has(p.id)) faute(p, "identifiant en double");
  ids.add(p.id);
  if (!AILES.includes(p.wing)) faute(p, `aile inconnue ${p.wing}`);
  if (!Number.isInteger(p.year) || p.year < 2006 || p.year > 2046) faute(p, "année hors de 2006 → 2046");
  const futur = p.year > 2026;
  if (p.isFuture !== futur) faute(p, "isFuture incohérent avec l'année");
  if (futur ? !["planned", "speculative"].includes(p.status) : p.status !== "real") faute(p, `statut ${p.status} incohérent`);
  if (futur && !(p.basedOn?.source && p.basedOn?.label?.fr && p.basedOn?.label?.en)) faute(p, "futur sans basedOn complet");
  if (!futur && p.basedOn !== null) faute(p, "réel avec basedOn");
  for (const u of [p.source, p.basedOn?.source].filter(Boolean)) if (!/^https:\/\/\S+$/.test(u)) faute(p, `adresse invalide ${u}`);
  for (const k of ["title", "country", "shortDesc", "whyItMatters", "realStats"]) for (const l of ["fr", "en"]) if (!p[k]?.[l]?.trim()) faute(p, `${k}.${l} manquant`);
  if (!p.author?.trim()) faute(p, "auteur manquant");
  const [genre, nom] = String(p.model).split(":");
  if (p.isHero ? genre !== "hero" || !HEROS.has(nom) : genre !== "glyph" || !EMBLEMES.has(nom)) faute(p, `modèle ${p.model} invalide`);
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(p))) faute(p, "emoji");
}
for (const a of AILES) {
  const ps = pieces.filter((p) => p.wing === a);
  for (let y = 2006; y <= 2046; y++) if (!ps.some((p) => p.year === y)) fautes.push(`${a} : aucune pièce en ${y}`);
  const h = ps.filter((p) => p.isHero).length;
  if (h < 6 || h > 8) fautes.push(`${a} : ${h} héros (attendu 6 à 8)`);
}

if (process.argv.includes("--liens")) {
  const urls = [...new Set(pieces.flatMap((p) => [p.source, p.basedOn?.source].filter(Boolean)))];
  const ko = [];
  for (let k = 0; k < urls.length; k += 8) {
    await Promise.all(
      urls.slice(k, k + 8).map(async (u) => {
        try {
          const r = await fetch(u, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) museum-link-check" }, signal: AbortSignal.timeout(20000) });
          if (r.status >= 400) ko.push(`${r.status} ${u}`);
        } catch (e) {
          ko.push(`ERR ${u} (${e.cause?.code ?? e.name})`);
        }
      }),
    );
  }
  console.log(`liens : ${urls.length} vérifiés, ${ko.length} en échec`);
  ko.forEach((x) => console.log("  " + x));
}

if (fautes.length) {
  console.error(`${fautes.length} faute(s) :\n` + fautes.map((f) => "  " + f).join("\n"));
  process.exit(1);
}
console.log(`exhibits.json conforme : ${pieces.length} pièces, ${AILES.length} ailes, ${pieces.filter((p) => p.isHero).length} héros`);
