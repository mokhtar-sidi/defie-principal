/**
 * Typographie française à l'affichage : `collection.ts` porte des apostrophes droites et des espaces simples.
 * (Copie locale du réglage de la fiche de pièce : le carnet ne dépend pas d'un autre périmètre.)
 */

/** Apostrophe courbe : « l'assistant » → « l’assistant ». */
export const apostrophes = (texte: string): string => texte.replace(/(\p{L})'(\p{L})/gu, "$1’$2");

/**
 * Apostrophe courbe, espace insécable avant « : ; ? ! % » et à l'intérieur des guillemets français,
 * et entre un nombre et son unité (« 7 km ») : un deux-points ne commence jamais une ligne.
 */
export const typo = (texte: string): string =>
  apostrophes(texte)
    .replace(/ ([:;?!»%])/g, " $1")
    .replace(/« /g, "« ")
    .replace(/(\d) (km\/h|km|cm|mm|kg|m|°C|kW|MW|GW|W|Mt|Gt)(?![\p{L}\d])/gu, "$1 $2");
