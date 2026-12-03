"use client";

/**
 * Panneau de l'étape (bloc encre à droite sur ordinateur, feuille sous la maquette sur téléphone) :
 *  – le visuel de l'étape : la pièce du musée en 3D (`PieceVisuel`), son dessin sans 3D ;
 *  – le cartel : titre (cible du focus), lieu · mention d'honnêteté, « Lire le récit », liens.
 * Le texte du récit est TOUJOURS dans le HTML ; la phrase lue à voix haute est surlignée.
 */
import dynamic from "next/dynamic";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { getPiece } from "@/data/collection";
import { ETAPES, NB_ETAPES, type EtapeVisite, type NumeroEtape } from "@/data/visite";
import { useQuality } from "@/lib/quality";
import { HREF_FIN } from "./Bar";
import styles from "./Panel.module.css";

/** La pièce en 3D est chargée à part : three n'est téléchargé qu'avec elle. */
const PieceVisuel = dynamic(() => import("./PieceVisuel"), { ssr: false });

function Chevron({ ouvert }: { ouvert: boolean }) {
  return (
    <svg className={styles.chevron} data-open={ouvert} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/**
 * Visuel d'une étape. Le dessin de la pièce est toujours là, dessous : c'est lui qu'on voit pendant le chargement de la 3D
 * et sans 3D (mode léger, WebGL absent) ; il est alors décrit aux lecteurs d'écran. Avec la 3D, c'est le canvas qui porte la description.
 */
function Visuel({ slug }: { slug: string }) {
  const { use3D } = useQuality();
  const titre = getPiece(slug)?.titre ?? slug;
  return (
    <div className={styles.fill}>
      <PieceThumb slug={slug} className={styles.poster} alt={use3D ? "" : `Dessin de la pièce : ${titre}`} />
      {use3D && <PieceVisuel slug={slug} />}
    </div>
  );
}

/** Fondu-glissement entre deux visuels ; instantané si l'on réduit les animations. */
function useDiaporama(courant: NumeroEtape, reduit: boolean) {
  const [etat, setEtat] = useState<{ courant: NumeroEtape; sortant: NumeroEtape | null; dir: 1 | -1; anime: boolean }>({
    courant,
    sortant: null,
    dir: 1,
    anime: false,
  });
  if (etat.courant !== courant) {
    setEtat({ courant, sortant: reduit ? null : etat.courant, dir: courant > etat.courant ? 1 : -1, anime: !reduit });
  }
  useEffect(() => {
    if (etat.sortant === null) return;
    const t = window.setTimeout(() => setEtat((s) => ({ ...s, sortant: null })), 360);
    return () => window.clearTimeout(t);
  }, [etat.sortant, etat.courant]);
  return etat;
}

interface Props {
  etape: NumeroEtape;
  data: EtapeVisite;
  recitOuvert: boolean;
  onToggleRecit: () => void;
  /** Phrase en cours de narration (surlignée), −1 si rien n'est lu. */
  phraseActive: number;
  titreRef: Ref<HTMLHeadingElement>;
  /** Placement dans la grille de la page. */
  className?: string;
}

export function Panel({ etape, data, recitOuvert, onToggleRecit, phraseActive, titreRef, className }: Props) {
  const { reducedMotion } = useQuality();
  const show = useDiaporama(etape, reducedMotion);
  const idRecit = `recit-${etape}`;

  // À la dernière étape, la barre du bas porte déjà le lien vers le souvenir : on ne le répète pas ici.
  const liens = etape === NB_ETAPES ? data.liens.filter((l) => l.href !== HREF_FIN) : data.liens;

  // Nouvelle étape : le panneau (qui défile seul sur ordinateur) revient en haut.
  const racine = useRef<HTMLElement>(null);
  const premiere = useRef(true);
  useEffect(() => {
    if (premiere.current) {
      premiere.current = false;
      return;
    }
    racine.current?.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }, [etape, reducedMotion]);

  return (
    <section ref={racine} className={[styles.panel, className].filter(Boolean).join(" ")} aria-label="Pièce et récit de l’étape">
      <div className={styles.cadre} style={{ "--dir": show.dir } as CSSProperties}>
        {[show.sortant, show.courant].map((n) => {
          if (n === null) return null;
          const sortant = n === show.sortant && n !== show.courant;
          return (
            <div
              key={n}
              className={styles.slide}
              data-phase={sortant ? "out" : show.anime ? "in" : "static"}
              aria-hidden={sortant ? true : undefined}
              inert={sortant ? true : undefined}
            >
              <Visuel slug={ETAPES[n - 1].piece} />
            </div>
          );
        })}
      </div>
      <p className={styles.legende} key={`legende-${etape}`}>
        {data.legende}
      </p>

      <article className={styles.cartel} key={etape}>
        <h2 ref={titreRef} tabIndex={-1} className={styles.titre}>
          <span className={styles.eyebrow}>
            Étape {etape} sur {NB_ETAPES}
          </span>
          <span className={styles.nom}>{data.nom}</span>
        </h2>
        <p className={styles.meta}>
          {data.lieu} · <span className={styles.mention}>{data.mention}</span>
        </p>

        <button type="button" className={styles.recitBtn} aria-expanded={recitOuvert} aria-controls={idRecit} onClick={onToggleRecit}>
          <Icon name="text" size={18} />
          <span>Lire le récit</span>
          <Chevron ouvert={recitOuvert} />
        </button>
        <div id={idRecit} className={styles.recit} hidden={!recitOuvert}>
          <p className={styles.texte} lang="fr">
            {data.recit.map((phrase, i) => (
              <Fragment key={i}>
                <span
                  className={phrase.startsWith("«") ? styles.parole : styles.phrase}
                  data-actif={i === phraseActive ? "true" : undefined}
                  style={{ "--i": i } as CSSProperties}
                >
                  {phrase}
                </span>{" "}
              </Fragment>
            ))}
          </p>
          <p className={styles.note}>{data.note}</p>
        </div>

        {liens.length > 0 && (
          <div className={styles.liens}>
            {liens.map((l) =>
              l.externe ? (
                <a key={l.href} className="btn btn--ghost btn--sm" href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                  <Icon name="arrow-up-right" size={16} />
                  {l.precision && <span className="sr-only"> ({l.precision})</span>}
                </a>
              ) : (
                <Link key={l.href} className="btn btn--ghost btn--sm" href={l.href}>
                  {l.label}
                  <Icon name="arrow-right" size={16} />
                </Link>
              ),
            )}
          </div>
        )}
      </article>
    </section>
  );
}
