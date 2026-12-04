"use client";

/**
 * Choix de la langue : de vrais liens (fonctionnent sans JavaScript). Avec JavaScript, on retombe sur
 * l'année en cours : le chapitre qui occupe le milieu de l'écran au moment du clic.
 */
import { LANGUES, accueil, type Langue } from "@/i18n/config";
import styles from "./SiteHeader.module.css";

const NOMS: Record<Langue, string> = { fr: "Français", en: "English" };

/** Ancre du chapitre au milieu de l'écran (#a2039), ou chaîne vide hors de la frise. */
function anneeEnCours(): string {
  const milieu = window.innerHeight / 2;
  for (const s of document.querySelectorAll<HTMLElement>("section[id^=a]")) {
    const r = s.getBoundingClientRect();
    if (r.top <= milieu && r.bottom >= milieu) return `#${s.id}`;
  }
  return "";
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
            const ancre = anneeEnCours();
            if (!ancre) return;
            e.preventDefault();
            window.location.assign(`${accueil(l)}${ancre}`);
          }}
        >
          {l.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}
