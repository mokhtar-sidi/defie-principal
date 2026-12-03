import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <div className={`page-top container ${styles.page}`}>
      <p className="eyebrow">Erreur 404 · Page introuvable</p>
      <h1 className={styles.title}>Cette salle n&rsquo;existe pas (encore).</h1>
      <p className="lede">
        Ce souvenir s&rsquo;est peut-être effacé. Reprenez la visite par le plan du musée, ou parcourez les réussites
        de 2006 à 2046 sur la chronologie.
      </p>
      <p className={styles.actions}>
        <Link className="btn btn--primary" href="/plan">
          Explorer le plan du musée
          <Icon name="arrow-right" size={18} />
        </Link>
        <Link className="btn btn--ghost" href="/chronologie">
          Parcourir la chronologie
        </Link>
      </p>
      <p>
        <Link className={styles.home} href="/">
          Retour à l&rsquo;accueil
        </Link>
      </p>
    </div>
  );
}
