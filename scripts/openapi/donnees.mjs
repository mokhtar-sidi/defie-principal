/** Charge les VRAIES données du musée (src/data/*.ts) sans build : Node retire les types, un hook résout « ./collection ». */
import { register } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
register("../lib/ts-resolve.mjs", import.meta.url);
const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

/** Exports lus dans chaque fichier : si l'un disparaît ou change de nom, le build s'arrête avec un message clair. */
const ATTENDUS = {
  "src/data/collection.ts": [
    "SALLES",
    "PIECES",
    "getPiece",
    "getSalle",
    "piecesDeSalle",
    "piecesChronologiques",
    "doublePage",
    "ANNEE_CHARNIERE",
    "ANNEE_DEBUT",
    "ANNEE_FIN",
    "NB_REELLES",
    "NB_IMAGINEES",
    "PIECE_SOUVENIR",
    "PIECE_ORIGINE",
  ],
  "src/data/story.ts": ["TITRE_MUSEE", "PERIODE_MUSEE", "SOUS_TITRE_MUSEE", "PHRASE_VOYAGE", "QUESTION_FIL_ROUGE", "CITATION", "MENTION_RECIT", "MENTION_SCENARIO", "LIEU_SOUVENIR"],
  "src/data/visite.ts": ["ETAPES", "TITRE_VISITE", "INTRO_VISITE", "MENTION_DOCUMENTE"],
  "src/data/souvenir.ts": ["TITRE", "SURTITRE", "LIEU_CARTEL", "LEGENDE_CROQUIS", "PHRASE_CROQUIS", "REPERES", "LISTE_TITRE", "LISTE_META", "SCHEMA", "FINALE"],
};

export async function chargerDonnees() {
  const mods = {};
  const manquants = [];
  for (const [fichier, noms] of Object.entries(ATTENDUS)) {
    mods[fichier] = await imp(fichier);
    for (const n of noms) if (mods[fichier][n] === undefined) manquants.push(`${fichier} : ${n}`);
  }
  if (manquants.length) throw new Error("Données du musée : exports introuvables\n  - " + manquants.join("\n  - "));
  const pick = (fichier) => Object.fromEntries(ATTENDUS[fichier].map((n) => [n, mods[fichier][n]]));
  return {
    ...pick("src/data/collection.ts"),
    ...pick("src/data/story.ts"),
    ...pick("src/data/visite.ts"),
    /** Écran 6 : le souvenir de 2046 (textes, repères, schéma, finale). */
    SOUV: mods["src/data/souvenir.ts"],
  };
}
