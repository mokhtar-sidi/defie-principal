import { Icon } from "@/components/ui/Icon";
import type { Piece, Source } from "@/data/collection";
import styles from "./Cartel.module.css";

/**
 * La plupart des sources sont des pages en anglais (NASA, CERN, Nobel…) : on le dit au lecteur d'écran
 * (prononciation correcte). Est français : un titre accentué, ou une page d'un site en .fr / fr.wikipedia.org.
 */
function langueDuTitre(s: Source): "en" | undefined {
  if (/[àâçéèêëîïôùûüœ]/i.test(s.titre)) return undefined;
  try {
    const hote = new URL(s.url).hostname;
    if (hote.startsWith("fr.") || hote.endsWith(".fr")) return undefined;
  } catch {
    /* URL illisible : on ne déclare aucune langue */
    return undefined;
  }
  return "en";
}

/**
 * Bloc « Source » des pièces documentées : lien externe bien visible (nouvel onglet, signalé) + sources complémentaires.
 */
export function SourceBlock({ piece }: { piece: Piece }) {
  const { source, sourcesComplementaires } = piece;
  if (!source) return null;
  return (
    <section className={styles.source} aria-labelledby="source-titre">
      <h2 id="source-titre" className={styles.sourceTitle}>
        <Icon name="landmark" size={16} />
        Source
      </h2>

      <a className={styles.sourceCard} href={source.url} target="_blank" rel="noopener noreferrer">
        <span className={styles.sourceOrg}>{source.organisme}</span>
        <span className={styles.sourceName} lang={langueDuTitre(source)}>
          {source.titre}
        </span>
        <span className={styles.sourceGo}>
          Consulter la source
          <Icon name="arrow-up-right" size={16} />
        </span>
        <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
      </a>
      <p className={styles.newTab}>
        <Icon name="arrow-up-right" size={14} />
        S’ouvre dans un nouvel onglet
      </p>

      {sourcesComplementaires && sourcesComplementaires.length > 0 && (
        <div className={styles.sourceMore}>
          <p className={styles.sourceMoreTitle}>Pour aller plus loin</p>
          <ul>
            {sourcesComplementaires.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  <strong>{s.organisme}</strong>
                  {" — "}
                  <span lang={langueDuTitre(s)}>{s.titre}</span>
                  <Icon name="arrow-up-right" size={14} />
                  <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
