/** Charge les VRAIES données du musée (src/data/*.ts) sans build : Node retire les types, un hook résout « ./collection ». */
import { register } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
register("../lib/ts-resolve.mjs", import.meta.url);
const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);

export async function chargerDonnees() {
  const c = await imp("src/data/collection.ts");
  const s = await imp("src/data/story.ts");
  const v = await imp("src/data/visite.ts");
  const so = await imp("src/data/souvenir.ts");
  return {
    SALLES: c.SALLES,
    PIECES: c.PIECES,
    getPiece: c.getPiece,
    getSalle: c.getSalle,
    piecesDeSalle: c.piecesDeSalle,
    piecesChronologiques: c.piecesChronologiques,
    ANNEE_CHARNIERE: c.ANNEE_CHARNIERE,
    PIECE_CLE: c.PIECE_CLE,
    PIECE_ORIGINE: c.PIECE_ORIGINE,
    PHRASE_VOYAGE: s.PHRASE_VOYAGE,
    QUESTION_FIL_ROUGE: s.QUESTION_FIL_ROUGE,
    CITATION: s.CITATION,
    MENTION_RECIT: s.MENTION_RECIT,
    ETAPES: v.ETAPES,
    TITRE_VISITE: v.TITRE_VISITE,
    SOUV: so,
  };
}
