"use client";

/**
 * Après la scène : « La collection » (cartels papier + vignettes), « Les autres salles » et le retour au plan.
 * La collection suit le filtre de la scène (avec un rappel et un bouton pour tout réafficher).
 */
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { PieceCartel } from "@/components/ui/PieceCartel";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { Reveal } from "@/components/ui/Reveal";
import { SaveToNotebook } from "@/components/ui/SaveToNotebook";
import { SALLES, lienPiece, type Piece, type Salle, type SalleSlug } from "@/data/collection";
import styles from "./Collection.module.css";
import { ThumbBackdrop } from "./ThumbBackdrop";

const FILTRE_TEXTE = { documente: "pièces documentées", imagine: "pièces imaginées" } as const;

export function Collection({
  salle,
  pieces,
  total,
  filter,
  onReset,
}: {
  salle: Salle;
  pieces: Piece[];
  total: number;
  filter: "toutes" | "documente" | "imagine";
  onReset: () => void;
}) {
  const first = pieces[0];
  const last = pieces[pieces.length - 1];
  return (
    <section className={styles.collection} aria-labelledby="collection-titre">
      <div className="container">
        <Reveal>
          <p className="eyebrow">
            {salle.titre} · {total} pièces
          </p>
          <h2 id="collection-titre" className={styles.h2}>
            La collection
          </h2>
          <span className="rule" aria-hidden="true" />
          <p className="lede">
            {first && last ? `De ${first.annee} à ${last.annee}, ` : ""}chaque pièce dit si son histoire est documentée ou imaginée.
          </p>
          {filter !== "toutes" && (
            <p className={styles.filterNote}>
              Affichage : {FILTRE_TEXTE[filter]} ({pieces.length} sur {total}).{" "}
              <button type="button" className={styles.linkBtn} onClick={onReset}>
                Tout afficher
              </button>
            </p>
          )}
        </Reveal>

        <ul className={styles.grid}>
          {pieces.map((p, i) => (
            <li key={p.slug}>
              <Reveal delay={i * 0.06} className={styles.card}>
                <div className={styles.thumbWrap}>
                  <ThumbBackdrop piece={p} />
                  <PieceThumb slug={p.slug} className={styles.thumb} />
                </div>
                <PieceCartel piece={p} as="h3" className={styles.cartel}>
                  <p className={styles.size}>
                    <strong>Taille réelle&nbsp;:</strong> {p.tailleReelle}
                  </p>
                  <div className={styles.actions}>
                    <Link className="btn btn--primary btn--sm" href={lienPiece(p.slug, "salle")}>
                      Observer la pièce
                      <Icon name="arrow-right" size={16} />
                    </Link>
                    <SaveToNotebook slug={p.slug} onPaper className="btn btn--sm" />
                  </div>
                </PieceCartel>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function AutresSalles({ courante }: { courante: SalleSlug }) {
  const autres = SALLES.filter((s) => s.slug !== courante);
  return (
    <section className={styles.others} aria-labelledby="autres-titre">
      <div className="container">
        <Reveal>
          <p className="eyebrow">Le musée</p>
          <h2 id="autres-titre" className={styles.h2}>
            Les autres salles
          </h2>
          <span className="rule" aria-hidden="true" />
        </Reveal>
        <ul className={styles.rooms}>
          {autres.map((s, i) => (
            <li key={s.slug}>
              <Reveal delay={i * 0.08}>
                <Link href={`/salle/${s.slug}`} className={styles.room} style={{ "--teinte": s.teinte } as CSSProperties}>
                  <span className={styles.roomNum}>Salle {s.numero}</span>
                  <Icon name={s.icone} size={34} />
                  <span className={styles.roomTitle}>{s.titre}</span>
                  <span className={styles.roomLede}>{s.accroche}</span>
                  <span className={styles.roomGo}>
                    Entrer dans la salle
                    <Icon name="arrow-right" size={18} />
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className={styles.back}>
          <Link href="/plan" className="btn btn--ghost">
            <Icon name="arrow-left" size={18} />
            Retour au plan
          </Link>
        </p>
      </div>
    </section>
  );
}
