/**
 * Coupe le titre de la visite en deux lignes de longueur voisine (les deux blocs du titre : encre, puis ivoire).
 * « La route de la Lune » → « La route » / « de la Lune ». Un titre d'un seul mot reste sur une ligne.
 * Module neutre (ni « use client » ni React) : utilisable par le squelette serveur comme par la liste d'étapes.
 */
export function titreEnDeuxLignes(titre: string): [string, string] {
  const mots = titre.trim().split(/\s+/);
  if (mots.length < 2) return [titre.trim(), ""];
  let coupe = 1;
  let ecart = Infinity;
  for (let i = 1; i < mots.length; i++) {
    const e = Math.abs(mots.slice(0, i).join(" ").length - mots.slice(i).join(" ").length);
    if (e < ecart) {
      ecart = e;
      coupe = i;
    }
  }
  return [mots.slice(0, coupe).join(" "), mots.slice(coupe).join(" ")];
}
