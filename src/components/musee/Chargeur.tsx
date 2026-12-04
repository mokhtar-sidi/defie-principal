"use client";

/**
 * Écran de chargement : rendu par le serveur (visible dès la première image, avant le JavaScript), il suit la vraie
 * progression du monde 3D (`chargement.ts`) et s'efface quand la visite peut commencer. Le millésime avance de 2006
 * à 2046 avec le chargement : on entre dans le musée en traversant ses quarante années.
 * Sans WebGL, il s'efface tout de suite (les pages restent lisibles) ; sans JavaScript, une règle <noscript> le masque.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { chargement } from "./chargement";
import styles from "./Chargeur.module.css";

const serveur = () => chargement.lire();

export function Chargeur({ langue }: { langue: Langue }) {
  const d = DICTIONNAIRES[langue].chargement;
  const { progres, etape } = useSyncExternalStore(chargement.abonner, chargement.lire, serveur);
  const [parti, setParti] = useState(false);

  useEffect(() => {
    const c = document.createElement("canvas");
    if (!c.getContext("webgl2")) chargement.maj({ etape: "pret" });
  }, []);
  // une fois effacé (fondu de 0,8 s), il quitte la page
  useEffect(() => {
    if (etape !== "pret") return;
    const t = window.setTimeout(() => setParti(true), 900);
    return () => window.clearTimeout(t);
  }, [etape]);
  if (parti) return null;

  const annee = 2006 + Math.round(40 * progres);
  return (
    <div className={`${styles.chargeur} chargeur-musee`} data-pret={etape === "pret" || undefined} role="status" aria-live="polite">
      <div className={styles.centre}>
        <p className={styles.surtitre}>{d.surtitre}</p>
        <p className={styles.annee} aria-hidden="true">
          {annee}
        </p>
        <div className={styles.barre} aria-hidden="true">
          <span style={{ transform: `scaleX(${progres})` }} />
        </div>
        <p className={styles.etat}>
          <span>{d.etapes[etape]}</span>
          <span className={styles.pourcent}>{Math.round(progres * 100)} %</span>
        </p>
      </div>
    </div>
  );
}
