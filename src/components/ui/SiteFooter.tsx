import Link from "next/link";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.brand}>
          <span className={styles.mono}>
            M<i>/</i>46
          </span>
          <span>Mémoires de 2046 · musée numérique des réussites humaines</span>
        </p>
        <p className={styles.legal}>
          Équipe 404 · Nuit de l&rsquo;Info 2026. Les histoires de 2027 à 2046 sont <strong>imaginées</strong> ; chaque pièce
          documentée renvoie à sa source.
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
