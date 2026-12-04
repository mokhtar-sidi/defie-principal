import type { Metadata } from "next";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "@/styles/globals.css";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import styles from "./global-not-found.module.css";

/** 404 des adresses inconnues : la langue n'est pas connue ici, la page est donc bilingue. */
const fr = DICTIONNAIRES.fr.introuvable;
const en = DICTIONNAIRES.en.introuvable;

export const metadata: Metadata = { title: `${fr.titre} · ${en.titre}` };

export default function GlobalNotFound() {
  return (
    <html lang="fr">
      <body>
        <main className={styles.page}>
          <p className={styles.code}>404</p>
          <h1 className={styles.title}>{fr.texte}</h1>
          <p className={styles.title} lang="en">
            {en.texte}
          </p>
          <p className={styles.liens}>
            <a className={styles.lien} href="/">
              {fr.retour}
            </a>
            <a className={styles.lien} href="/en" lang="en">
              {en.retour}
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
