"use client";

/**
 * Choix de la langue : de vrais liens (fonctionnent sans JavaScript). Avec JavaScript, on retombe sur la même
 * aile et la même année.
 */
import { estAile } from "@/data/musee";
import { LANGUES, accueil, adresseAile, type Langue } from "@/i18n/config";
import styles from "./SiteHeader.module.css";

const NOMS: Record<Langue, string> = { fr: "Français", en: "English" };

/** Même page dans l'autre langue : l'aile en cours et l'année regardée (#2012) suivent. */
function memePage(l: Langue): string {
  const aile = window.location.pathname.split("/").filter(Boolean).find((x) => estAile(x));
  return `${aile ? adresseAile(l, aile) : accueil(l)}${window.location.hash}`;
}

export function ChoixLangue({ langue, libelle }: { langue: Langue; libelle: string }) {
  return (
    <nav aria-label={libelle} className={styles.langues}>
      {LANGUES.map((l) => (
        <a
          key={l}
          href={accueil(l)}
          hrefLang={l}
          lang={l}
          aria-current={l === langue ? "true" : undefined}
          aria-label={NOMS[l]}
          className={styles.langue}
          onClick={(e) => {
            if (l === langue) {
              e.preventDefault();
              return;
            }
            e.preventDefault();
            window.location.assign(memePage(l));
          }}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}
