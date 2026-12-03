import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { Reveal } from "@/components/ui/Reveal";
import { StatusChip } from "@/components/ui/StatusChip";
import { getSalle, lienPiece, type Piece } from "@/data/collection";
import type { Origine } from "@/lib/navigation";
import { typo } from "./typo";
import { voisinesDeSalle } from "./voisines";
import styles from "./SameRoom.module.css";

/**
 * « Dans la même salle » : trois autres pièces de la salle (les plus proches dans le temps, hors Précédent / Suivant)
 * et un lien vers la salle entière. Le dessin de la vignette porte déjà l'année : dans le texte, elle n'est lue qu'à voix haute.
 */
export function SameRoom({ piece, from }: { piece: Piece; from?: Origine }) {
  const salle = getSalle(piece.salle);
  const { proches } = voisinesDeSalle(piece);
  if (!salle || proches.length === 0) return null;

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
          {proches.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={0.08 * i} className={styles.item}>
              <Link href={lienPiece(p.slug, from)} className={styles.card}>
                <PieceThumb slug={p.slug} className={styles.thumb} />
                <span className={styles.body}>
                  <span className="sr-only">{p.annee}. </span>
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
