import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { PIECE_SOUVENIR, SALLES, getPiece, piecesDeSalle } from "@/data/collection";
import { CITATION, LIEU_SOUVENIR, PERIODE_MUSEE, PHRASE_VOYAGE, QUESTION_FIL_ROUGE, SOUS_TITRE_MUSEE, TITRE_MUSEE } from "@/data/story";
import { SquareButton } from "./SquareButton";
import { CHAPITRES, INTRO_SALLES, KICKER_PLAN, KICKER_VISITE, LIEN_SOUVENIR, NOTE_VOYAGE, TITRE_SALLES, fr } from "./content";
import styles from "./Chapters.module.css";

/**
 * Textes des chapitres (vrai HTML). Chaque composant rend des ÉLÉMENTS FRÈRES, destinés à être les enfants
 * directs d'une <section aria-labelledby> posée par la page (épinglée ou classique). Un seul <h1> : l'entrée.
 */

const H = {
  entree: CHAPITRES[0].titreId,
  voyage: CHAPITRES[1].titreId,
  souvenir: CHAPITRES[2].titreId,
  question: CHAPITRES[3].titreId,
  salles: CHAPITRES[4].titreId,
};

/** Les deux grands carrés d'action (ouverture et dernier chapitre). */
function Squares({ tone }: { tone: "light" | "dark" }) {
  return (
    <div className={styles.squares}>
      <SquareButton href="/visite" label="Suivre la visite guidée" kicker={KICKER_VISITE} variant="primary" tone={tone} />
      <SquareButton href="/plan" label="Explorer le musée" kicker={KICKER_PLAN} variant="secondary" tone={tone} />
    </div>
  );
}

/** Chapitre 0 — ouverture, sur ivoire : blocs de titre encre / ivoire, période, sous-titre, deux gros carrés. */
export function EntreeTexte() {
  return (
    <>
      <h1 id={H.entree} className={styles.title}>
        <span className={styles.titleBlock}>{fr(TITRE_MUSEE)}</span>
      </h1>
      <p className={styles.period}>
        <span className={styles.periodBlock}>{PERIODE_MUSEE}</span>
      </p>
      <p className={styles.subtitle}>
        <span className={styles.subtitleBlock}>{fr(SOUS_TITRE_MUSEE)}</span>
      </p>
      <Squares tone="light" />
    </>
  );
}

/** Chapitre 1 — le voyage : la caméra est entrée dans la galerie. */
export function VoyageTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>2026 → 2046</p>
      <h2 id={H.voyage} className={styles.h2}>
        Un voyage depuis 2046
      </h2>
      <span className="rule" aria-hidden="true" />
      <p className={styles.body}>{fr(PHRASE_VOYAGE)}</p>
      <p className={styles.note}>{NOTE_VOYAGE}</p>
    </>
  );
}

/** Chapitre 2 — le souvenir de 2046 : la pièce exposée sur son socle, la parole d'une ingénieure (récit imaginé). */
export function SouvenirTexte() {
  const piece = getPiece(PIECE_SOUVENIR);
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>Un souvenir de 2046</p>
      <h2 id={H.souvenir} className={styles.h2}>
        {fr(piece?.titre ?? "Un souvenir de 2046")}
      </h2>
      <figure className={styles.memory}>
        <blockquote className={styles.memoryText}>
          <p>{fr(`« ${CITATION.texte} »`)}</p>
        </blockquote>
        <figcaption className={styles.memorySig}>{CITATION.signature}</figcaption>
      </figure>
      <div className={`cartel on-paper ${styles.legendCard}`}>
        <p className="cartel__meta">{LIEU_SOUVENIR}</p>
      </div>
      <Link href={LIEN_SOUVENIR} className="btn btn--ghost">
        Voir la fiche de la pièce
        <Icon name="arrow-right" size={18} />
      </Link>
    </>
  );
}

/** Chapitre 3 — la question qui traverse la visite guidée. */
export function QuestionTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>La question de la visite</p>
      <h2 id={H.question} className={styles.question}>
        {fr(QUESTION_FIL_ROUGE)}
      </h2>
      <div className={styles.actions}>
        <Link href="/visite" className="btn btn--primary">
          Suivre la visite guidée
          <Icon name="arrow-right" size={18} />
        </Link>
        <Link href="/plan" className="btn btn--ghost">
          Explorer le musée
        </Link>
      </div>
    </>
  );
}

/** Chapitre 4 — les salles (une arche chacune au fond de la galerie), puis les deux appels à l'action. */
export function SallesTexte() {
  return (
    <>
      <p className={`eyebrow ${styles.eyebrow}`}>Choisir son chemin</p>
      <h2 id={H.salles} className={styles.h2} tabIndex={-1}>
        {TITRE_SALLES}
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
                <small>{piecesDeSalle(s.slug).length} réussites</small>
              </span>
              <Icon name="arrow-right" size={18} className={styles.roomArrow} />
            </Link>
          </li>
        ))}
      </ul>
      <Squares tone="dark" />
    </>
  );
}
