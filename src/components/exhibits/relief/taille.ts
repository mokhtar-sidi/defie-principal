/**
 * Plus grande dimension RÉELLE de l'objet (en cm) lue dans le texte `Piece.tailleReelle`
 * (« Baie de serveurs ≈ 2 m de haut », « 11,5 × 6,1 cm », « Anneau de 27 km, à 100 m sous terre »…).
 * Prend la première mesure en unité de longueur (nm, µm, mm, cm, m, km) ; 30 cm si rien d'exploitable
 * (« Un message de 140 caractères », « Tour de vingt étages »…).
 * Sert seulement à l'échelle crédible (hauteur de socle) : le relief générique n'est pas à l'échelle.
 */
export const TAILLE_PAR_DEFAUT_CM = 30;

const NOMBRE = String.raw`\d+(?:[.,]\d+)?`;
const UNITES = String.raw`kilomètres?|nanomètres?|micromètres?|centimètres?|millimètres?|mètres?|km|nm|µm|μm|mm|cm|m`;
const MESURE = new RegExp(String.raw`((?:${NOMBRE}\s*[×x]\s*)*${NOMBRE})\s*(${UNITES})(?![\p{L}])`, "iu");

const EN_CM: Record<string, number> = {
  nm: 1e-7,
  nanomètre: 1e-7,
  µm: 1e-4,
  μm: 1e-4,
  micromètre: 1e-4,
  mm: 0.1,
  millimètre: 0.1,
  cm: 1,
  centimètre: 1,
  m: 100,
  mètre: 100,
  km: 1e5,
  kilomètre: 1e5,
};

export function parseTailleReelleCm(texte: string): number {
  const m = MESURE.exec(texte.replace(/[  ]/g, " "));
  if (!m) return TAILLE_PAR_DEFAUT_CM;
  const nombres = m[1].split(/[×x]/i).map((n) => parseFloat(n.replace(",", ".")));
  const unite = m[2].toLowerCase().replace(/s$/, "");
  const facteur = EN_CM[unite];
  const max = Math.max(...nombres);
  if (!facteur || !Number.isFinite(max) || max <= 0) return TAILLE_PAR_DEFAUT_CM;
  return max * facteur;
}
