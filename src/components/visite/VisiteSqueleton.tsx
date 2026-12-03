/**
 * Affiché pendant le chargement de la page (et sans JavaScript) : le titre, la liste des étapes et, dans <noscript>,
 * le récit complet des quatre étapes — l'information ne dépend ni du script ni de la 3D.
 */
import Link from "next/link";
import { ETAPES, INTRO_VISITE, TITRE_VISITE } from "@/data/visite";
import { titreEnDeuxLignes } from "./titre";
import styles from "./VisiteSqueleton.module.css";

const titre = titreEnDeuxLignes(TITRE_VISITE);

export function VisiteSqueleton() {
  return (
    <div className={styles.root}>
      <div className={styles.barreHaut} aria-hidden="true" />
      <div className={styles.contenu}>
        <p className={styles.kicker}>Visite guidée</p>
        <h1 className={styles.titre}>
          <span>{titre[0]}</span> {titre[1] && <span>{titre[1]}</span>}
        </h1>
        <p className={styles.intro}>{INTRO_VISITE}</p>
        <ol className={styles.liste} aria-label="Les quatre étapes de la visite">
          {ETAPES.map((e) => (
            <li key={e.numero}>
              <span className={styles.num} aria-hidden="true">
                {e.numero}
              </span>
              <span>{e.nom}</span>
            </li>
          ))}
        </ol>
        <p className={styles.attente} role="status">
          Préparation de la visite…
        </p>

        <noscript>
          <div className={styles.sansScript}>
            <p>La visite animée demande JavaScript. Voici le récit en texte.</p>
            {ETAPES.map((e) => (
              <section key={e.numero} className={styles.etape}>
                <h2>
                  Étape {e.numero} sur {ETAPES.length} · {e.nom}
                </h2>
                <p className={styles.meta}>
                  {e.lieu} · {e.mention}
                </p>
                <p>{e.recit.join(" ")}</p>
                <p className={styles.note}>{e.note}</p>
                {e.liens.map((l) => (
                  <p key={l.href}>
                    {l.externe ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href}>{l.label}</Link>
                    )}
                  </p>
                ))}
              </section>
            ))}
            <p>
              <Link href="/souvenir">Retrouver le souvenir</Link>
            </p>
          </div>
        </noscript>
      </div>
    </div>
  );
}
