"use client";

/**
 * Page d'entrée : l'interface du hall seulement (la rotonde est dans le monde 3D, monté une fois pour toute la visite).
 * Les six ailes sont aussi de vrais liens (sans JavaScript, au clavier, au lecteur d'écran) ; avec JavaScript, choisir
 * une aile fait marcher le visiteur jusqu'à elle.
 */
import { useEffect, useState } from "react";
import { AILES, NOMS_AILES } from "@/data/musee";
import { adresseAile, type Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { visite } from "./visite";
import styles from "./Hall.module.css";

export function Hall({ langue }: { langue: Langue }) {
  const d = DICTIONNAIRES[langue].accueil;
  // la marche d'entrée n'a lieu qu'à la première arrivée ; en revenant d'une aile, on est déjà dans le hall
  const [entree, setEntree] = useState(() => visite.lieu === null);

  useEffect(() => {
    visite.lieu = { type: "hall" };
    const fin = window.setTimeout(() => setEntree(false), 6000);
    const passer = () => {
      visite.passer = true;
      setEntree(false);
    };
    window.addEventListener("wheel", passer, { once: true, passive: true });
    window.addEventListener("keydown", passer, { once: true });
    return () => {
      window.clearTimeout(fin);
      window.removeEventListener("wheel", passer);
      window.removeEventListener("keydown", passer);
    };
  }, []);

  return (
    <div className={styles.hall}>
      <h1 className="sr-only">{DICTIONNAIRES[langue].ui.marque}</h1>
      <div className={styles.bas}>
        <p className={styles.aide} aria-hidden="true">
          {d.aide}
        </p>
        <nav aria-label={DICTIONNAIRES[langue].ui.ailes} className={styles.clavier}>
          <ol className={styles.ailes}>
            {AILES.map((a, i) => (
              <li key={a}>
                <a
                  href={adresseAile(langue, a)}
                  className={styles.aile}
                  onFocus={() => (visite.survol = i)}
                  onBlur={() => (visite.survol = null)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    visite.choix = i;
                  }}
                >
                  <span className={styles.numero}>{String(i + 1).padStart(2, "0")}</span>
                  {NOMS_AILES[a][langue]}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {entree && (
        <button
          type="button"
          className={styles.passer}
          onClick={() => {
            visite.passer = true;
            setEntree(false);
          }}
        >
          {d.passer}
        </button>
      )}
    </div>
  );
}
