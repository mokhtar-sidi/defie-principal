import { useMemo, type CSSProperties } from "react";
import { IMAGES } from "@/data/story";
import { CHAPITRES } from "./content";
import { EntreeTexte, PieceTexte, SallesTexte, VoyageTexte } from "./Chapters";
import { FramedPhoto } from "./FramedPhoto";
import { frameCssVars } from "./layout";
import styles from "./HomeClassic.module.css";

const [ENTREE, , VOYAGE, PIECE, SALLES] = CHAPITRES;

/**
 * Accueil sans 3D ni zone épinglée : mêmes textes et mêmes boutons que la version immersive, dans le même ordre
 * (portrait → voyage → pièce n° 1 avec la photographie de la clé → trois salles).
 */
export function HomeClassic() {
  const cssVars = useMemo(() => frameCssVars() as CSSProperties, []);
  return (
    <div className={styles.root} style={cssVars}>
      <a className={styles.skip} href={`#${SALLES.titreId}`}>
        Passer à l’essentiel
      </a>

      <section className={`${styles.hero} on-paper`} aria-labelledby={ENTREE.titreId}>
        <div className={styles.heroGrid}>
          <div className={styles.stack}>
            <EntreeTexte />
          </div>
          <figure className={styles.heroArt}>
            <FramedPhoto priority />
            <figcaption className={styles.tag}>Nouakchott, 2046 · Récit imaginé</figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={VOYAGE.titreId}>
        <div className={`${styles.inner} ${styles.narrow} ${styles.stack}`}>
          <VoyageTexte />
        </div>
      </section>

      <section className={styles.dark} aria-labelledby={PIECE.titreId}>
        <div className={`${styles.inner} ${styles.pieceGrid}`}>
          <div className={styles.stack}>
            <PieceTexte />
          </div>
          <figure className={styles.keyFigure}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.keyPhoto} src={IMAGES.cle.src} alt={IMAGES.cle.alt} width={IMAGES.cle.width} height={IMAGES.cle.height} loading="lazy" decoding="async" />
          </figure>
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
