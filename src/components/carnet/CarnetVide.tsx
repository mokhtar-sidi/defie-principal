import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PIECE_CLE, lienPiece } from "@/data/collection";
import { CroquisCle, TamponAnnee } from "./decor";
import pages from "./PageCarnet.module.css";
import styles from "./CarnetVide.module.css";

/** Page de gauche d'un carnet vierge : une feuille blanche, un titre à la plume, un croquis à la mine de plomb. */
export function PageBlanche() {
  return (
    <div className={`${pages.page} ${pages.gauche} ${styles.blanche} on-paper`} aria-hidden="true">
      <header className={pages.entete}>
        <span className={pages.etiquette}>Ma visite</span>
      </header>
      <p className={styles.titreManuscrit}>Ma visite au musée</p>
      <div className={styles.lignes} />
      <CroquisCle className={styles.croquis} />
    </div>
  );
}

/** Page de droite d'un carnet vierge : le message, l'action principale et le lien vers la clé. */
export function PageVide() {
  return (
    <section className={`${pages.page} ${pages.droite} ${styles.vide} on-paper`} aria-labelledby="carnet-vide-titre" data-carnet="vide">
      <header className={pages.entete}>
        <span className={pages.etiquette}>Première page</span>
      </header>
      <TamponAnnee className={pages.tampon} />
      <div className={styles.message}>
        <h2 id="carnet-vide-titre" className={styles.titre}>
          Votre carnet est vide.
        </h2>
        <p className={styles.texte}>
          Gardez une pièce pendant votre visite : elle s’épingle ici, face à son futur imaginé ou à la réalisation qui l’a inspirée.
        </p>
        <div className={styles.actions}>
          <Link href="/plan" className="btn btn--primary">
            Choisir ma première pièce
            <Icon name="arrow-right" size={18} />
          </Link>
          <Link href={lienPiece(PIECE_CLE, "carnet")} className={styles.lien}>
            Ou commencer par la clé
            <Icon name="key" size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
