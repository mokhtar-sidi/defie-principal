import { Fragment } from "react";
import styles from "./Cartel.module.css";

/**
 * Typographie française à l'affichage (les données de collection.ts portent des apostrophes droites) :
 * apostrophe ’, espace insécable avant « : ; ? ! » et à l'intérieur des guillemets.
 */
export const typo = (s: string): string =>
  s
    .replace(/(\p{L})'(\p{L})/gu, "$1’$2")
    .replace(/ ([:;?!»])/g, " $1")
    .replace(/« /g, "« ");

/** Titre : un mot à trait d'union (« sous-marin ») ne se coupe jamais en fin de ligne. */
export function TitreSansCoupure({ texte }: { texte: string }) {
  const mots = typo(texte).split(" ");
  return (
    <>
      {mots.map((mot, i) => (
        <Fragment key={i}>
          {mot.includes("-") ? <span className={styles.insecable}>{mot}</span> : mot}
          {i < mots.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
