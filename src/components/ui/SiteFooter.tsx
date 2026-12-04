import type { Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import styles from "./SiteFooter.module.css";

export function SiteFooter({ langue }: { langue: Langue }) {
  return (
    <footer className={styles.footer}>
      <p>{DICTIONNAIRES[langue].ui.pied}</p>
    </footer>
  );
}
