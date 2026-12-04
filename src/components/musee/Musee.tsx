"use client";

/**
 * Une aile du musée : la galerie 3D en plein écran, une légende (année, statut, titre), la frise des années
 * en bas, la fiche complète dans un panneau.
 *
 * On avance en faisant défiler la page : une « piste » de sections (une par pièce, chacune avec son titre et
 * son bouton de fiche pour les lecteurs d'écran et le clavier) donne la progression ; la galerie la suit avec
 * un amortissement. Glisser à la souris tourne le regard, qui revient seul. Cliquer une pièce ouvre sa fiche.
 * L'adresse garde l'année regardée (#2012) : un lien partagé ouvre la même pièce.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AILES, ANNEE_PRESENTE, NOMS_AILES, type Aile, type Embleme, type Piece } from "@/data/musee";
import { accueil, adresseAile, type Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { EmblemeSvg } from "./EmblemeSvg";
import { visite } from "./visite";
import styles from "./Musee.module.css";


const domaine = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const emblemeDe = (p: Piece): Embleme | null => (p.model.startsWith("glyph:") ? (p.model.slice(6) as Embleme) : null);

export function Musee({ aile, langue, pieces }: { aile: Aile; langue: Langue; pieces: Piece[] }) {
  const d = DICTIONNAIRES[langue].musee;
  const n = AILES.indexOf(aile);
  const piste = useRef<HTMLDivElement>(null);
  const fiche = useRef<HTMLDialogElement>(null);
  const [indice, setIndice] = useState(0);
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [webgl, setWebgl] = useState(true);
  const p = pieces[indice];

  // la page dit au monde 3D où l'on est ; la progression = position de défilement dans la piste, en pièces
  useEffect(() => {
    visite.lieu = { type: "aile", aile: n };
    const maj = () => {
      const el = piste.current;
      if (!el) return;
      const h = window.innerHeight;
      // deux sections avant les pièces : le couloir (vers le hall, −2) et la vue d'ensemble de la salle (−1)
      visite.cible = Math.max(-2, Math.min(pieces.length - 1, (window.scrollY - el.offsetTop) / h - 2));
    };
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    window.addEventListener("resize", maj);
    const c = document.createElement("canvas");
    if (!c.getContext("webgl2")) setWebgl(false);
    return () => {
      window.removeEventListener("scroll", maj);
      window.removeEventListener("resize", maj);
    };
  }, [n, pieces.length]);

  const allerA = useCallback(
    (i: number, doux = false) => {
      const el = piste.current;
      if (!el) return;
      const k = Math.max(-2, Math.min(pieces.length - 1, i));
      window.scrollTo({ top: el.offsetTop + (k + 2) * window.innerHeight, behavior: doux && !visite.reduit ? "smooth" : "instant" });
    },
    [pieces.length],
  );

  // ouverture sur l'année de l'adresse (#2012), sinon sur la vue d'ensemble de la salle
  useEffect(() => {
    const an = Number(window.location.hash.slice(1));
    const k = pieces.findIndex((x) => x.year === an);
    allerA(k >= 0 ? k : -1);
  }, [pieces, allerA]);

  const ouvrir = useCallback((i: number) => {
    setOuverte(i);
    const dlg = fiche.current;
    if (dlg && !dlg.open) dlg.showModal();
  }, []);

  // le monde signale la pièce regardée et les clics sur les pièces de cette aile
  useEffect(() => {
    visite.surIndice = (a, i) => {
      if (a !== n) return;
      setIndice(i);
      history.replaceState(history.state, "", `#${pieces[i].year}`);
    };
    visite.surOuvrir = (a, i) => {
      if (a === n) ouvrir(i);
    };
    return () => {
      visite.surIndice = null;
      visite.surOuvrir = null;
    };
  }, [n, pieces, ouvrir]);

  // retour au hall (clavier) : on recule jusqu'au seuil, le visiteur ressort en marchant
  const router = useRouter();
  const sortir = useCallback(() => {
    if (!webgl || visite.reduit) router.push(accueil(langue));
    else allerA(-2, true);
  }, [router, langue, webgl, allerA]);

  const f = ouverte !== null ? pieces[ouverte] : null;
  const iFutur = pieces.findIndex((x) => x.year > ANNEE_PRESENTE);

  return (
    <div className={styles.musee} data-ere={p.isFuture ? "futur" : "passe"}>
      {!webgl && <p className={styles.sansWebgl}>{d.sansWebgl}</p>}

      <nav className={styles.ailes} aria-label={DICTIONNAIRES[langue].ui.ailes}>
        {AILES.map((a) => (
          <Link key={a} href={adresseAile(langue, a)} aria-current={a === aile ? "page" : undefined} className={styles.aile}>
            {NOMS_AILES[a][langue]}
          </Link>
        ))}
      </nav>

      {/* légende : ce que l'on regarde */}
      <div className={styles.legende} aria-live="polite">
        <p className={styles.surtitre}>
          <span className={styles.annee}>{p.year}</span>
          <span className={styles.statut} data-statut={p.status}>
            {d.statut[p.status]}
          </span>
        </p>
        <p className={styles.titre}>{p.title[langue]}</p>
        <p className={styles.auteur}>
          {p.author} · {p.country[langue]}
        </p>
        <button type="button" className={styles.bouton} onClick={() => ouvrir(indice)}>
          {d.fiche}
        </button>
      </div>
      <p className={styles.aide} aria-hidden="true">
        {d.defiler}
      </p>

      {/* frise des années : les traits sont le dessin ; un seul curseur natif les pilote (doigt, souris, clavier) */}
      <div className={styles.frise}>
        <ol aria-hidden="true">
          {pieces.map((x, i) => (
            <li key={x.id} data-futur={x.isFuture || undefined} data-heros={x.isHero || undefined} data-seuil={i === iFutur || undefined} data-courant={i === indice || undefined}>
              <span className={styles.trait} />
              {(x.year % 5 === 1 || x.year === 2046 || i === iFutur) && <span className={styles.repere}>{x.year}</span>}
              {i === iFutur && <span className={styles.aujourdhui}>{d.aujourdhui}</span>}
            </li>
          ))}
        </ol>
        <input
          type="range"
          className={styles.curseur}
          min={0}
          max={pieces.length - 1}
          step={1}
          value={indice}
          aria-label={d.frise}
          aria-valuetext={`${p.year} · ${p.title[langue]}`}
          onChange={(e) => allerA(Number(e.target.value))}
        />
      </div>

      {/* la piste : une section par pièce ; c'est elle que l'on fait défiler */}
      <div ref={piste} className={styles.piste}>
        <section className={styles.travee} aria-label={d.retourHall}>
          <button type="button" className={styles.acces} onClick={sortir}>
            {d.retourHall}
          </button>
        </section>
        <section className={styles.travee} aria-label={d.ensemble}>
          <button type="button" className={styles.acces} onFocus={() => allerA(-1)}>
            {d.ensemble}
          </button>
        </section>
        {pieces.map((x, i) => (
          <section key={x.id} id={`p${x.year}`} className={styles.travee} aria-labelledby={`t-${x.id}`}>
            <h2 id={`t-${x.id}`} className="sr-only">
              {x.year} · {x.title[langue]}
            </h2>
            <button type="button" className={styles.acces} onFocus={() => allerA(i)} onClick={() => ouvrir(i)}>
              {d.ficheDe(x.year, x.title[langue])}
            </button>
          </section>
        ))}
      </div>

      {/* la fiche */}
      <dialog
        ref={fiche}
        className={styles.fiche}
        aria-labelledby="fiche-titre"
        onClose={() => setOuverte(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) fiche.current?.close();
        }}
      >
        {f && (
          <article className={styles.ficheCorps} data-ere={f.isFuture ? "futur" : "passe"}>
            <header className={styles.ficheTete}>
              <p className={styles.surtitre}>
                <span>{NOMS_AILES[f.wing][langue]}</span>
                <span className={styles.annee}>{f.year}</span>
                <span className={styles.statut} data-statut={f.status}>
                  {d.statut[f.status]}
                </span>
              </p>
              <button type="button" className={styles.fermer} onClick={() => fiche.current?.close()} aria-label={DICTIONNAIRES[langue].ui.fermer}>
                ×
              </button>
            </header>
            {emblemeDe(f) && <EmblemeSvg nom={emblemeDe(f)!} className={styles.ficheEmbleme} />}
            <h2 id="fiche-titre" className={styles.ficheTitre}>
              {f.title[langue]}
            </h2>
            <p className={styles.auteur}>
              {f.author} · {f.country[langue]}
            </p>
            <p className={styles.chapo}>{f.shortDesc[langue]}</p>
            <dl className={styles.donnees}>
              <div>
                <dt>{d.pourquoi}</dt>
                <dd>{f.whyItMatters[langue]}</dd>
              </div>
              <div>
                <dt>{f.isFuture ? d.objectifs : d.chiffres}</dt>
                <dd className={styles.chiffre}>{f.realStats[langue]}</dd>
              </div>
              {f.basedOn && (
                <div>
                  <dt>{d.fondeSur}</dt>
                  <dd>
                    <a href={f.basedOn.source} target="_blank" rel="noopener noreferrer">
                      {f.basedOn.label[langue]} <span className="sr-only">{d.nouvelOnglet}</span>
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt>{d.source}</dt>
                <dd>
                  <a href={f.source} target="_blank" rel="noopener noreferrer">
                    {domaine(f.source)} <span className="sr-only">{d.nouvelOnglet}</span>
                  </a>
                </dd>
              </div>
            </dl>
            <footer className={styles.ficheNav}>
              <button type="button" disabled={ouverte === 0} onClick={() => ouverte !== null && (setOuverte(ouverte - 1), allerA(ouverte - 1))}>
                ← {d.precedente}
              </button>
              <button type="button" disabled={ouverte === pieces.length - 1} onClick={() => ouverte !== null && (setOuverte(ouverte + 1), allerA(ouverte + 1))}>
                {d.suivante} →
              </button>
            </footer>
          </article>
        )}
      </dialog>
    </div>
  );
}
