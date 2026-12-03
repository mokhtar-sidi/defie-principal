"use client";

/**
 * Panneau de l'étape (bloc encre à droite sur ordinateur, feuille sous la maquette sur téléphone) :
 *  – le visuel de l'étape : portrait recadré (1), visualiseur de la clé (2), maquette 3D de la centrale (3) ;
 *  – le cartel : titre (cible du focus), lieu · mention d'honnêteté, « Lire le récit », liens.
 * Le texte du récit est TOUJOURS dans le HTML ; la phrase lue à voix haute est surlignée.
 */
import dynamic from "next/dynamic";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import { PieceThumb } from "@/components/ui/PieceThumb";
import { ETAPES, NB_ETAPES, type EtapeVisite, type NumeroEtape } from "@/data/visite";
import { FOCUS_GARDIENNE, IMAGES } from "@/data/story";
import { useQuality } from "@/lib/quality";
import styles from "./Panel.module.css";
import { SLUG_CENTRALE, type VueApi } from "./vue";

/* ── Chargements différés : three n'est téléchargé qu'à la première visite des étapes 2 et 3. ── */
function ClePhoto() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={styles.cover} src={IMAGES.cle.src} alt={IMAGES.cle.alt} width={IMAGES.cle.width} height={IMAGES.cle.height} />
  );
}
const KeyViewer = dynamic(() => import("@/components/piece/KeyViewer"), { ssr: false, loading: () => <ClePhoto /> });
const CentraleScene = dynamic(() => import("./CentraleScene"), {
  ssr: false,
  loading: () => <PieceThumb slug={SLUG_CENTRALE} className={styles.poster} />,
});

/** Étape 4 : le visuel est la cour éclairée en fond de page ; le cadre du panneau n'est pas répété. */
const CADRE_A_L_ETAPE_4 = false;
const aUnCadre = (n: NumeroEtape) => CADRE_A_L_ETAPE_4 || ETAPES[n - 1].visuel !== "salle";

/* ── Icônes locales (absentes du jeu partagé) ── */
function Chevron({ ouvert }: { ouvert: boolean }) {
  return (
    <svg className={styles.chevron} data-open={ouvert} width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
function MoinsLoupe() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M8 11h6" />
    </svg>
  );
}

/* ── Visuels ── */
/** Photographie recadrée sur son point d'intérêt (visage, main, serrure) : le cadre est un conteneur pour les unités `cqw`/`cqh`. */
function PhotoRecadree({ image, fx }: { image: { src: string; width: number; height: number; alt: string }; fx: number }) {
  return (
    <div className={styles.focusBox}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.focusImg}
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        decoding="async"
        style={{ "--fx": fx, "--ratio": image.width / image.height } as CSSProperties}
      />
    </div>
  );
}

const PortraitGardienne = () => <PhotoRecadree image={IMAGES.gardienne} fx={FOCUS_GARDIENNE.recadrageX} />;
const CourEclairee = () => <PhotoRecadree image={IMAGES.courEclairee} fx={0.7} />;

/** Commandes DOM de la maquette 3D (doublent le glisser-pincer) : chacune agit réellement sur la caméra. */
function CommandesVue({ apiRef }: { apiRef: MutableRefObject<VueApi | null> }) {
  return (
    <div className={styles.vue} role="group" aria-label="Commandes de la maquette">
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.rotate(-35)} aria-label="Tourner la maquette vers la gauche" title="Tourner vers la gauche">
        <span className={styles.flip}>
          <Icon name="rotate" size={20} />
        </span>
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.rotate(35)} aria-label="Tourner la maquette vers la droite" title="Tourner vers la droite">
        <Icon name="rotate" size={20} />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.zoom(0.78)} aria-label="Rapprocher la maquette" title="Rapprocher">
        <Icon name="zoom-in" size={20} />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.zoom(1.28)} aria-label="Éloigner la maquette" title="Éloigner">
        <MoinsLoupe />
      </button>
      <button type="button" className={styles.vueBtn} onClick={() => apiRef.current?.reset()} aria-label="Réinitialiser la vue" title="Réinitialiser la vue">
        <Icon name="compass" size={20} />
      </button>
    </div>
  );
}

function VisuelCentrale() {
  const { use3D } = useQuality();
  const apiRef = useRef<VueApi | null>(null);
  const [pret, setPret] = useState(false);
  useEffect(() => {
    if (!use3D) setPret(false);
  }, [use3D]);
  if (!use3D) return <PieceThumb slug={SLUG_CENTRALE} className={styles.poster} />;
  return (
    <>
      <CentraleScene apiRef={apiRef} onReady={() => setPret(true)} />
      {pret && <CommandesVue apiRef={apiRef} />}
    </>
  );
}

function Visuel({ visuel }: { visuel: EtapeVisite["visuel"] }) {
  switch (visuel) {
    case "gardienne":
      return <PortraitGardienne />;
    case "cle":
      return (
        <div className={styles.fill}>
          <KeyViewer compact className={styles.keyViewer} />
        </div>
      );
    case "centrale":
      return <VisuelCentrale />;
    case "salle":
      return <CourEclairee />;
  }
}

/**
 * Fondu-glissement entre deux visuels ; instantané si l'on réduit les animations.
 * `dernier` : la dernière étape qui a un cadre (le cadre replié garde sa légende le temps de se refermer).
 */
function useDiaporama(courant: NumeroEtape, reduit: boolean) {
  const [etat, setEtat] = useState<{ courant: NumeroEtape; sortant: NumeroEtape | null; dir: 1 | -1; anime: boolean; dernier: NumeroEtape }>(() => ({
    courant,
    sortant: null,
    dir: 1,
    anime: false,
    dernier: aUnCadre(courant) ? courant : 1,
  }));
  if (etat.courant !== courant) {
    setEtat({
      courant,
      sortant: reduit ? null : etat.courant,
      dir: courant > etat.courant ? 1 : -1,
      anime: !reduit,
      dernier: aUnCadre(courant) ? courant : etat.dernier,
    });
  }
  useEffect(() => {
    if (etat.sortant === null) return;
    // Vers une étape sans cadre, le visuel reste le temps que le cadre se referme (0,5 s).
    const t = window.setTimeout(() => setEtat((s) => ({ ...s, sortant: null })), aUnCadre(etat.courant) ? 360 : 560);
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

  // Le cadre du visuel se replie (sans saut) quand l'étape n'en a pas : à l'étape 4 la cour éclairée occupe le fond de la page.
  const aCadre = aUnCadre(show.courant);
  const cadreData = ETAPES[show.dernier - 1];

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
    <section ref={racine} className={[styles.panel, className].filter(Boolean).join(" ")} aria-label="Témoignage de l’étape">
      <div className={styles.repli} data-ferme={aCadre ? undefined : "true"} aria-hidden={aCadre ? undefined : true} inert={aCadre ? undefined : true}>
        <div className={styles.repliInterieur}>
          <div className={styles.cadre} style={{ "--dir": show.dir } as CSSProperties}>
            {[show.sortant, show.courant].map((n) => {
              if (n === null) return null;
              const sortant = n === show.sortant && n !== show.courant;
              if (!aUnCadre(n)) return null;
              return (
                <div
                  key={n}
                  className={styles.slide}
                  data-phase={sortant ? (aCadre ? "out" : "static") : show.anime ? "in" : "static"}
                  aria-hidden={sortant ? true : undefined}
                  inert={sortant ? true : undefined}
                >
                  <Visuel visuel={ETAPES[n - 1].visuel} />
                </div>
              );
            })}
          </div>
          <p className={styles.legende} key={`legende-${cadreData.numero}`}>
            {cadreData.legende}
          </p>
        </div>
      </div>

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

        {data.liens.length > 0 && (
          <div className={styles.liens}>
            {data.liens.map((l) =>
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
