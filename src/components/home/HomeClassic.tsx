import { Picto } from "@/components/ui/Picto";
import { PIECE_SOUVENIR } from "@/data/collection";
import { CHAPITRES } from "./content";
import { EntreeTexte, QuestionTexte, SallesTexte, SouvenirTexte, VoyageTexte } from "./Chapters";
import { MaquetteDrawing } from "./HomePoster";
import styles from "./HomeClassic.module.css";

const [ENTREE, VOYAGE, SOUVENIR, QUESTION, SALLES] = CHAPITRES;

/**
 * Accueil sans 3D ni zone épinglée : mêmes textes et mêmes boutons que la version immersive, dans le même ordre
 * (ouverture → voyage → souvenir de 2046 → question → salles). Pas de photographie : la silhouette du musée à
 * l'ouverture, le pictogramme de la pièce du souvenir à la place de la pièce exposée.
 */
export function HomeClassic() {
  return (
    <div className={styles.root}>
      <a className={styles.skip} href={`#${SALLES.titreId}`}>
        Passer à l’essentiel
      </a>

      <section className={`${styles.hero} on-paper`} aria-labelledby={ENTREE.titreId}>
        <div className={styles.heroGrid}>
          <div className={styles.stack}>
            <EntreeTexte />
          </div>
          <div className={styles.heroArt}>
            <MaquetteDrawing className={styles.drawing} />
          </div>
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={VOYAGE.titreId}>
        <div className={`${styles.inner} ${styles.narrow} ${styles.stack}`}>
          <VoyageTexte />
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={SOUVENIR.titreId}>
        <div className={`${styles.inner} ${styles.pieceGrid}`}>
          <div className={styles.stack}>
            <SouvenirTexte />
          </div>
          <div className={styles.pictoPanel} aria-hidden="true">
            <Picto slug={PIECE_SOUVENIR} size={240} className={styles.picto} />
          </div>
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={QUESTION.titreId}>
        <div className={`${styles.inner} ${styles.narrow} ${styles.stack}`}>
          <QuestionTexte />
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={SALLES.titreId} id={SALLES.id}>
        <div className={`${styles.inner} ${styles.stack}`}>
          <SallesTexte />
        </div>
      </section>
    </div>
  );
}
