import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SaveToNotebook } from "@/components/ui/SaveToNotebook";
import { StatusChip } from "@/components/ui/StatusChip";
import { PIECE_SOUVENIR, getPiece, getSalle, lienPiece, type Piece } from "@/data/collection";
import type { Origine } from "@/lib/navigation";
import { SourceBlock } from "./SourceBlock";
import { TitreSansCoupure, typo } from "./typo";
import styles from "./Cartel.module.css";

/** Délai d'apparition : les éléments du cartel s'écrivent l'un après l'autre. */
const delai = (n: number) => Math.min(n * 0.07, 0.6);

/**
 * Le cartel : papier, encre. Salle, date et statut en blocs-étiquettes encre, titre (h1), lieu, événement,
 * récit en phrases courtes, taille, source (pièces réelles) ou bandeau « Scénario imaginé » (pièces imaginées), actions.
 * L'action principale est unique : elle mène à la pièce associée (réalisation réelle ↔ futur imaginé) ;
 * elle est « arrimée » en bas de l'écran (ordinateur) tant que le cartel n'est pas lu en entier.
 */
export function Cartel({ piece, from }: { piece: Piece; from?: Origine }) {
  const salle = getSalle(piece.salle);
  const associee = getPiece(piece.associeA);
  const imagine = piece.statut === "imagine";
  const lienAssociee = associee ? lienPiece(associee.slug, from) : undefined;

  return (
    <article className={`cartel on-paper ${styles.paper}`} aria-labelledby="piece-titre">
      <Reveal as="p" className={styles.salle} delay={delai(0)}>
        <Link href={`/salle/${piece.salle}`} className={styles.salleLink}>
          {salle && <Icon name={salle.icone} size={16} />}
          <span>{salle?.titre ?? "Salle"}</span>
        </Link>
      </Reveal>

      <Reveal className={styles.labels} delay={delai(1)}>
        <time className={styles.date} dateTime={String(piece.annee)}>
          {piece.annee}
        </time>
        <StatusChip statut={piece.statut} className={styles.status} />
      </Reveal>

      <Reveal delay={delai(2)}>
        <h1 id="piece-titre" className={styles.title} data-long={piece.titre.length > 32 ? "true" : undefined}>
          <TitreSansCoupure texte={piece.titre} />
        </h1>
      </Reveal>
      <Reveal as="p" className={styles.lieu} delay={delai(3)}>
        {typo(piece.lieu)}
      </Reveal>

      {imagine && (
        <Reveal delay={delai(3)}>
          <div className={styles.banner}>
            <Icon name="sparkle" size={22} />
            <div>
              <p className={styles.bannerTitle}>Scénario imaginé&nbsp;— ceci n’existe pas encore</p>
              <p className={styles.bannerText}>Un futur possible, inspiré d’une réalisation réelle.</p>
            </div>
          </div>
        </Reveal>
      )}

      <Reveal as="p" className={styles.event} delay={delai(4)}>
        {typo(piece.evenement)}
      </Reveal>
      {piece.noteDate && (
        <Reveal as="p" className={styles.note} delay={delai(4)}>
          {typo(piece.noteDate)}
        </Reveal>
      )}

      <div className={styles.story}>
        {piece.resume.map((phrase, i) => (
          <Reveal as="p" key={phrase} delay={delai(5 + i)}>
            {typo(phrase)}
          </Reveal>
        ))}
      </div>

      <Reveal as="p" className={styles.size} delay={delai(6)}>
        <Icon name="hand" size={20} />
        <span>
          {/* Un objet imaginé n'a pas de taille « réelle » : on parle d'une taille envisagée */}
          <strong>{imagine ? "Taille envisagée" : "Taille réelle"}&nbsp;:</strong> {typo(piece.tailleReelle)}
        </span>
      </Reveal>

      {!imagine && (
        <Reveal delay={delai(6)}>
          <SourceBlock piece={piece} />
        </Reveal>
      )}

      {/* L'action principale : unique, arrimée en bas de l'écran sur ordinateur */}
      <div className={styles.dock}>
        {lienAssociee && associee && (
          <Link href={lienAssociee} className={`btn btn--ink ${styles.main}`}>
            <span className={styles.mainText}>
              <span className={styles.mainLabel}>{imagine ? "Comprendre l’origine" : "Voir le futur imaginé"}</span>
              <span className={styles.mainSub}>
                <span className="sr-only">&nbsp;: </span>
                {typo(associee.titreCourt)}
                <span aria-hidden="true"> · </span>
                <span className="sr-only">, </span>
                {associee.annee}
              </span>
            </span>
            <Icon name="arrow-right" size={20} />
          </Link>
        )}
      </div>

      <Reveal className={styles.actions} delay={delai(6)}>
        <SaveToNotebook slug={piece.slug} onPaper className={`btn btn--ghost ${styles.full}`} />
        {piece.slug === PIECE_SOUVENIR && (
          <Link href="/souvenir" className={styles.textLink}>
            Retrouver le souvenir de 2046
            <Icon name="arrow-right" size={18} />
          </Link>
        )}
      </Reveal>
    </article>
  );
}
