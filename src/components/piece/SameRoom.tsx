import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { StatusChip } from "@/components/ui/StatusChip";
import { getSalle, lienPiece, piecesDeSalle, type Piece } from "@/data/collection";
import type { Origine } from "@/lib/navigation";
import { SafeThumb } from "./SafeThumb";
import { typo } from "./typo";
import styles from "./SameRoom.module.css";

/** « Dans la même salle » : les trois autres pièces de la salle + lien vers la salle. */
export function SameRoom({ piece, from }: { piece: Piece; from?: Origine }) {
  const salle = getSalle(piece.salle);
  const autres = piecesDeSalle(piece.salle).filter((p) => p.slug !== piece.slug);
  if (!salle || autres.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="meme-salle-titre">
      <div className={styles.inner}>
        <Reveal className={styles.head}>
          <div>
            <p className="eyebrow">{salle.titre}</p>
            <h2 id="meme-salle-titre" className={styles.title}>
              Dans la même salle
            </h2>
          </div>
          <Link href={`/salle/${salle.slug}`} className="btn btn--ghost btn--sm">
            Voir toute la salle
            <Icon name="arrow-right" size={18} />
          </Link>
        </Reveal>

        <ul className={styles.list}>
          {autres.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={0.08 * i} className={styles.item}>
              <Link href={lienPiece(p.slug, from)} className={styles.card}>
                <SafeThumb slug={p.slug} className={styles.thumb} />
                <span className={styles.body}>
                  <span className={styles.year}>{p.annee}</span>
                  <span className={styles.name}>{typo(p.titreCourt)}</span>
                  <StatusChip statut={p.statut} className={styles.chip} />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
