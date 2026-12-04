import Link from "next/link";
import { PREMIERE_ANNEE_FUTURE } from "@/data/frise";
import { accueil, type Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { ChoixLangue } from "./ChoixLangue";
import styles from "./SiteHeader.module.css";

/** En-tête minimal : le nom, le raccourci vers le futur imaginé, le choix de la langue. */
export function SiteHeader({ langue }: { langue: Langue }) {
  const ui = DICTIONNAIRES[langue].ui;
  return (
    <header className={styles.header}>
      <Link href={accueil(langue)} className={styles.marque}>
        <span className={styles.monogramme} aria-hidden="true">
          M/46
        </span>
        {ui.marque}
      </Link>
      <div className={styles.droite}>
        <a href={`${accueil(langue)}#a${PREMIERE_ANNEE_FUTURE}`} className={styles.lien}>
          {ui.allerAuFutur}
        </a>
        <ChoixLangue langue={langue} libelle={ui.langue} />
      </div>
    </header>
  );
}
