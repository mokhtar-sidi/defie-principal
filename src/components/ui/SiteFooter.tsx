import Link from "next/link";
import { NB_IMAGINEES, NB_REELLES } from "@/data/collection";
import { PERIODE_MUSEE, TITRE_MUSEE } from "@/data/story";
import styles from "./SiteFooter.module.css";

/** `id="pied-de-page"` : rendu inerte par l'en-tête pendant que le menu mobile est ouvert. */
export function SiteFooter() {
  return (
    <footer id="pied-de-page" className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.brand}>
          <span className={styles.mono} aria-hidden="true">
            M<i>/</i>46
          </span>
          <span className={styles.names}>
            <span>Mémoires de 2046</span>
            <span className={styles.museum}>
              {TITRE_MUSEE}, {PERIODE_MUSEE}
            </span>
          </span>
        </p>
        <p className={styles.legal}>
          Équipe 404 · Nuit de l&rsquo;Info 2026. {NB_REELLES} réussites réelles, chacune reliée à sa source&nbsp;;{" "}
          {NB_IMAGINEES} réussites <strong>imaginées</strong> jusqu&rsquo;en 2046, toujours signalées comme telles.
        </p>
        <nav aria-label="Pied de page" className={styles.nav}>
          <Link href="/plan">Plan du musée</Link>
          <Link href="/chronologie">Chronologie</Link>
          <Link href="/visite">Visite guidée</Link>
          <Link href="/carnet">Mon carnet</Link>
        </nav>
      </div>
    </footer>
  );
}
