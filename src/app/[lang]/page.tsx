import Link from "next/link";
import { notFound } from "next/navigation";
import { EmblemeSvg } from "@/components/musee/EmblemeSvg";
import { AILES, NOMS_AILES, piecesDeAile, type Aile, type Embleme } from "@/data/musee";
import { adresseAile, estLangue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import styles from "./accueil.module.css";

/** Emblème de chaque aile sur sa porte. */
const PORTE: Record<Aile, Embleme> = { sante: "adn", technologie: "puce", espace: "fusee", ia: "reseau", energie: "eclair", defense: "bouclier" };

/** L'entrée du musée : six portes. Chacune montre sa première et sa dernière pièce, le réel et la projection. */
export default async function Accueil({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!estLangue(lang)) notFound();
  const d = DICTIONNAIRES[lang].accueil;
  return (
    <div className={styles.accueil}>
      <header className={styles.tete}>
        <p className="etiquette">{d.surtitre}</p>
        <h1 className={styles.titre}>{d.titre}</h1>
        <p className={styles.chapo}>{d.chapo}</p>
        <p className={styles.legende}>
          <span data-ere="passe">{d.legendeReel}</span>
          <span data-ere="futur">{d.legendeFutur}</span>
        </p>
      </header>
      <ol className={styles.portes}>
        {AILES.map((aile, k) => {
          const pieces = piecesDeAile(aile);
          const reelle = pieces.filter((p) => !p.isFuture).at(-1)!;
          const future = pieces.at(-1)!;
          return (
            <li key={aile}>
              <Link href={adresseAile(lang, aile)} className={styles.porte}>
                <span className={styles.numero}>{String(k + 1).padStart(2, "0")}</span>
                <EmblemeSvg nom={PORTE[aile]} className={styles.embleme} />
                <span className={styles.nom}>{NOMS_AILES[aile][lang]}</span>
                <span className={styles.compte}>
                  {d.pieces(pieces.length)} · {d.heros(pieces.filter((p) => p.isHero).length)}
                </span>
                <span className={styles.extremes}>
                  <span data-ere="passe">
                    {reelle.year} · {reelle.title[lang]}
                  </span>
                  <span data-ere="futur">
                    {future.year} · {future.title[lang]}
                  </span>
                </span>
                <span className={styles.entrer}>{d.entrer} →</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
