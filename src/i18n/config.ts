/**
 * Langues du site. Le français est la langue par défaut, servie sans préfixe (« / ») ;
 * l'anglais est servi sous « /en ». La réécriture « / » → « /fr » est dans next.config.ts.
 */
export const LANGUES = ["fr", "en"] as const;
export type Langue = (typeof LANGUES)[number];
export const LANGUE_DEFAUT: Langue = "fr";

export const estLangue = (v: string): v is Langue => (LANGUES as readonly string[]).includes(v);

/** Adresse publique de l'accueil dans une langue. */
export const accueil = (l: Langue) => (l === LANGUE_DEFAUT ? "/" : `/${l}`);

/** Adresse publique d'une aile du musée dans une langue (« /sante », « /en/sante »). */
export const adresseAile = (l: Langue, aile: string) => (l === LANGUE_DEFAUT ? `/${aile}` : `/${l}/${aile}`);
