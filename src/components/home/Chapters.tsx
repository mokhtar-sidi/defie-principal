import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { SALLES } from "@/data/collection";
import { CITATION, PHRASE_VOYAGE, QUESTION_FIL_ROUGE } from "@/data/story";
import { SquareButton } from "./SquareButton";
import {
  CHAPITRES,
  INTRO_SALLES,
  LEGENDE_CLE,
  LIEN_CLE,
  SOUS_TITRE,
  TEXTE_PORTRAIT,
  TEXTE_VOYAGE,
  TEXTE_VOYAGE_NOTE,
  fr,
} from "./content";
import styles from "./Chapters.module.css";

/**
 * Textes des chapitres (vrai HTML). Chaque composant rend des ÉLÉMENTS FRÈRES, destinés à être les enfants
 * directs d'une <section aria-labelledby> posée par la page (épinglée ou classique). Un seul <h1> : l'entrée.
 */

const H = {
  entree: CHAPITRES[0].titreId,
  portrait: CHAPITRES[1].titreId,
  voyage: CHAPITRES[2].titreId,
  piece: CHAPITRES[3].titreId,
  salles: CHAPITRES[4].titreId,
};

/** Chapitre 0 — état Intro, sur ivoire : blocs de titre encre/ivoire, citation, phrase, deux gros carrés. */
export function EntreeTexte() {
  return (
    <>
      <h1 id={H.entree} className={styles.title}>
        <span className={styles.titleBlock}>Mémoires de 2046</span>
      </h1>
      <p className={styles.subtitle}>
        <span className={styles.subtitleBlock}>{SOUS_TITRE}</span>
      </p>
      <figure className={styles.quote}>
        <blockquote className={styles.quoteText}>
          <p>{fr(`« ${CITATION.texte} »`)}</p>
        </blockquote>
        <figcaption className={styles.quoteSig}>
          <span className={styles.sigName}>{CITATION.signature}</span>
          <span className="chip chip--imag">{CITATION.mention}</span>
        </figcaption>
      </figure>
      <p className={styles.lede}>{fr(PHRASE_VOYAGE)}</p>
      <div className={styles.squares}>
        <SquareButton href="/visite" label="Suivre l’histoire de la clé" kicker="Visite guidée · 3 min" variant="primary" tone="light" />
        <SquareButton href="/plan" label="Explorer le musée" kicker="Plan · 3 salles" variant="secondary" tone="light" />
      </div>
    </>
  );
}

/** Chapitre 1 — le portrait accroché dans la galerie : un cartel, pas une répétition de la citation. */
export function PortraitTexte() {
  return (
    <div className={`cartel on-paper ${styles.cartelCard}`}>
      <p className="cartel__meta">Nouakchott, 2046 · Récit imaginé</p>
      <h2 id={H.portrait} className="cartel__title">
        La gardienne
      </h2>
      <p className="cartel__text">{TEXTE_PORTRAIT}</p>
    </div>
  );
}

/** Chapitre 2 — la caméra recule : on découvre la galerie. */
export function VoyageTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>2026 → 2046</p>
      <h2 id={H.voyage} className={styles.h2}>
        Un voyage depuis 2046
      </h2>
      <span className="rule" aria-hidden="true" />
      <p className={styles.body}>{fr(TEXTE_VOYAGE)}</p>
      <p className={styles.note}>{TEXTE_VOYAGE_NOTE}</p>
    </>
  );
}

/** Chapitre 3 — Pièce n° 1 : la clé, sous sa vitrine. */
export function PieceTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>Pièce n°&nbsp;1</p>
      <h2 id={H.piece} className={styles.question}>
        {fr(QUESTION_FIL_ROUGE)}
      </h2>
      <div className={`cartel on-paper ${styles.legendCard}`}>
        <p className="cartel__meta">{LEGENDE_CLE}</p>
      </div>
      <Link href={LIEN_CLE} className="btn btn--ghost">
        Examiner la clé
        <Icon name="arrow-right" size={18} />
      </Link>
    </>
  );
}

/** Chapitre 4 — trois salles, puis les deux appels à l'action. */
export function SallesTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>Choisir son chemin</p>
      <h2 id={H.salles} className={styles.h2} tabIndex={-1}>
        Trois salles
      </h2>
      <p className={styles.intro}>{fr(INTRO_SALLES)}</p>
      <ul className={styles.rooms}>
        {SALLES.map((s) => (
          <li key={s.slug}>
            <Link href={`/salle/${s.slug}`} className={styles.room} style={{ "--teinte": s.teinte } as CSSProperties}>
              <span className={styles.roomNum} aria-hidden="true">
                {s.numero}
              </span>
              <Icon name={s.icone} size={22} className={styles.roomIcon} />
              <span className={styles.roomText}>
                <strong>{s.nom}</strong>
                <small>{s.objetDuPlan}</small>
              </span>
              <Icon name="arrow-right" size={18} className={styles.roomArrow} />
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.squares}>
        <SquareButton href="/visite" label="Suivre l’histoire de la clé" kicker="Visite guidée · 3 min" variant="primary" tone="dark" />
        <SquareButton href="/plan" label="Explorer le musée" kicker="Plan · 3 salles" variant="secondary" tone="dark" />
      </div>
    </>
  );
}
