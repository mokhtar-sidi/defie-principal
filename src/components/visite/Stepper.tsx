"use client";

/**
 * Progression de la visite : liste des étapes en blocs encre (colonne de gauche sur ordinateur,
 * bandeau compact en haut sur téléphone). L'étape courante porte le contour vert vif (sélection) et aria-current="step".
 */
import type { MouseEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { ETAPES, NB_ETAPES, TITRE_VISITE, etapeHref, type NumeroEtape } from "@/data/visite";
import { titreEnDeuxLignes } from "./titre";
import styles from "./Stepper.module.css";

interface Props {
  etape: NumeroEtape;
  /** Aller à l'étape n sans recharger la page (historique du navigateur à jour). */
  onGo: (n: number) => void;
}

/** Clic simple = navigation interne ; clic modifié (nouvel onglet…) = comportement normal du lien. */
export function clicInterne(e: MouseEvent<HTMLAnchorElement>, aller: () => void) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  aller();
}

const titre = titreEnDeuxLignes(TITRE_VISITE);

export function Stepper({ etape, onGo }: Props) {
  const courante = ETAPES[etape - 1];
  return (
    <div className={styles.rail}>
      <header className={styles.intro}>
        <p className={styles.kicker}>Visite guidée · environ 3 min</p>
        <h1 className={styles.h1}>
          <span>{titre[0]}</span> {titre[1] && <span>{titre[1]}</span>}
        </h1>
      </header>

      <nav className={styles.nav} aria-label="Étapes de la visite">
        <ol className={styles.list}>
          {ETAPES.map((e) => {
            const etat = e.numero < etape ? "done" : e.numero === etape ? "current" : "todo";
            return (
              <li key={e.numero} className={styles.item} data-state={etat}>
                <a
                  className={styles.step}
                  href={etapeHref(e.numero)}
                  aria-current={etat === "current" ? "step" : undefined}
                  onClick={(ev) => clicInterne(ev, () => onGo(e.numero))}
                >
                  <span className={styles.num} aria-hidden="true">
                    {etat === "done" ? <Icon name="check" size={16} /> : e.numero}
                  </span>
                  <span className={styles.txt}>
                    <span className={styles.label}>Étape {e.numero}</span>
                    <span className={styles.name}>{e.nom}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>

        {/* Téléphone : nom de l'étape courante à côté des pastilles (les noms des autres étapes restent lus par les lecteurs d'écran). */}
        <p className={styles.current} aria-hidden="true">
          <span className={styles.currentLabel}>
            Étape {etape} sur {NB_ETAPES}
          </span>
          <span className={styles.currentName}>{courante.nom}</span>
        </p>

        <div
          className={styles.progress}
          role="progressbar"
          aria-label={`Progression de la visite « ${TITRE_VISITE} »`}
          aria-valuemin={1}
          aria-valuemax={NB_ETAPES}
          aria-valuenow={etape}
          aria-valuetext={`Étape ${etape} sur ${NB_ETAPES}`}
        >
          <span className={styles.fill} style={{ width: `${(etape / NB_ETAPES) * 100}%` }} />
        </div>
      </nav>
    </div>
  );
}
