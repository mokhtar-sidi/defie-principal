import Link from "next/link";
import { accueil, type Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { ChoixLangue } from "./ChoixLangue";
import styles from "./SiteHeader.module.css";

/** En-tête minimal : le nom (retour à l'entrée du musée), le choix de la langue. */
export function SiteHeader({ langue }: { langue: Langue }) {
  const ui = DICTIONNAIRES[langue].ui;
  return (
    <header className={styles.header}>
      <Link href={accueil(langue)} className={styles.marque}>
        <span className={styles.monogramme} aria-hidden="true">
          M/46
        </span>
        <span className={styles.nom}>{ui.marque}</span>
      </Link>
      <div className={styles.droite}>
        <ChoixLangue langue={langue} libelle={ui.langue} />
      </div>
    </header>
  );
}
