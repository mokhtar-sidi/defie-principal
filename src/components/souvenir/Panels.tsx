"use client";

import Link from "next/link";
import { useId, type RefObject } from "react";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SaveToNotebook } from "@/components/ui/SaveToNotebook";
import { PIECE_ORIGINE, PIECE_SOUVENIR } from "@/data/collection";
import {
  BOUTON_CROQUIS,
  BOUTON_FINALE,
  BOUTON_RETROUVER,
  BOUTON_SCHEMA,
  FINALE,
  LEGENDE_CROQUIS,
  LIEU_CARTEL,
  LISTE_CONSIGNE,
  LISTE_FIN,
  LISTE_META,
  LISTE_TITRE,
  PHRASE_CROQUIS,
  REPERES,
  type RepereNum,
} from "@/data/souvenir";
import { useCarnet } from "@/lib/carnet";
import type { ReperId } from "./types";
import styles from "./Souvenir.module.css";

type FocusRef<T extends HTMLElement> = RefObject<T | null>;

/* ───────────── 1 · Ouverture : le souvenir est incomplet ───────────── */
export function PanelOuverture({ focusRef, onRetrouver }: { focusRef: FocusRef<HTMLParagraphElement>; onRetrouver: () => void }) {
  return (
    <div className={styles.panel} data-panel="croquis">
      <section className={`cartel on-paper ${styles.cartel}`} aria-label="Légende du tirage">
        <p className="cartel__meta">{LIEU_CARTEL}</p>
        <p className={styles.legende} tabIndex={-1} ref={focusRef}>
          {LEGENDE_CROQUIS}
        </p>
        <p className={styles.phrase}>{PHRASE_CROQUIS}</p>
      </section>
      <div className={styles.actions}>
        <button type="button" id="souvenir-retrouver" data-souvenir-js="" className="btn btn--primary" onClick={onRetrouver}>
          <Icon name="sparkle" size={18} />
          {BOUTON_RETROUVER}
        </button>
      </div>
    </div>
  );
}

/* ───────────── 2 · Ce qui fait vivre la base : trois repères ───────────── */
interface PanelReperesProps {
  focusRef: FocusRef<HTMLHeadingElement>;
  selected: ReperId;
  vus: readonly number[];
  schemaOpen: boolean;
  onPick: (id: RepereNum, el: HTMLButtonElement) => void;
  onFinale: () => void;
  onCroquis: () => void;
}

export function PanelReperes({ focusRef, selected, vus, schemaOpen, onPick, onFinale, onCroquis }: PanelReperesProps) {
  const titleId = useId();
  const tousVus = vus.length >= REPERES.length;
  return (
    <div className={styles.panel} data-panel="retrouve">
      <section className={`cartel on-paper ${styles.cartel}`} aria-labelledby={titleId}>
        <p className="cartel__meta">{LISTE_META}</p>
        <h2 id={titleId} className={`cartel__title ${styles.titreCartel}`} tabIndex={-1} ref={focusRef}>
          {LISTE_TITRE}
        </h2>
        <p className={styles.consigne}>{tousVus ? LISTE_FIN : LISTE_CONSIGNE}</p>

        {/* Liste équivalente numérotée : mêmes actions que les étiquettes de l'image (indispensable sur téléphone). */}
        <ol className={styles.reperes} aria-label="Les trois repères">
          {REPERES.map((r) => {
            const choisi = selected === r.id;
            return (
              <li key={r.id} className={styles.repere} data-selected={choisi}>
                <button
                  type="button"
                  className={styles.repereBtn}
                  data-repere-liste={r.id}
                  data-selected={choisi}
                  {...(r.ouvreSchema
                    ? { "aria-haspopup": "dialog" as const, "aria-expanded": schemaOpen }
                    : { "aria-pressed": choisi })}
                  onClick={(e) => onPick(r.id, e.currentTarget)}
                >
                  <span className={styles.repereNum} aria-hidden="true">
                    {r.id}
                  </span>
                  <span className={styles.repereTexte}>{r.legende}</span>
                </button>
                <div className={styles.detail} data-open={choisi}>
                  <div className={styles.detailInner}>
                    <p>{r.detail}</p>
                    {r.ouvreSchema && (
                      <button
                        type="button"
                        className="btn btn--on-paper btn--sm"
                        aria-haspopup="dialog"
                        aria-expanded={schemaOpen}
                        tabIndex={choisi ? 0 : -1}
                        onClick={(e) => onPick(r.id, e.currentTarget)}
                      >
                        <Icon name="zoom-in" size={16} />
                        {BOUTON_SCHEMA}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className={styles.actions}>
        <button type="button" id="souvenir-finale" className="btn btn--primary" onClick={onFinale}>
          {BOUTON_FINALE}
          <Icon name="arrow-right" size={18} />
        </button>
        <button type="button" className={`btn btn--ghost btn--sm ${styles.discret}`} onClick={onCroquis}>
          {BOUTON_CROQUIS}
        </button>
      </div>
    </div>
  );
}

/* ───────────── 3 · Finale : pourquoi nous sommes restés ───────────── */
export function PanelFinale({ focusRef }: { focusRef: FocusRef<HTMLHeadingElement> }) {
  const titleId = useId();
  return (
    <div className={styles.panel} data-panel="finale">
      <section className={`cartel on-paper ${styles.cartel} ${styles.cartelFinale}`} aria-labelledby={titleId}>
        <p className="cartel__meta">{FINALE.meta}</p>
        <h2 id={titleId} className={`cartel__title ${styles.titreCartel}`} tabIndex={-1} ref={focusRef}>
          {FINALE.titre}
        </h2>

        <Reveal delay={0.1} y={14}>
          <figure className={styles.citation}>
            <blockquote>
              <p>
                «&nbsp;{FINALE.citation}&nbsp;»
              </p>
            </blockquote>
            <figcaption>
              <cite>{FINALE.signature}</cite>
              <span className="chip chip--imag">
                <Icon name="sparkle" size={14} />
                {FINALE.mention}
              </span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.25} y={14}>
          <div className={styles.reponse}>
            <p className={styles.question}>{FINALE.question}</p>
            <p className={styles.answer}>{FINALE.reponse}</p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

/** Actions de la finale : garder ce souvenir (la base lunaire), ajouter son origine (Chandrayaan-3), ouvrir le carnet, revenir au plan. */
export function FinaleActions({ onRetourTrajet }: { onRetourTrajet: () => void }) {
  const suggestionId = useId();
  const carnet = useCarnet();
  const garde = carnet.ready && carnet.has(PIECE_SOUVENIR);
  const origineGardee = carnet.ready && carnet.has(PIECE_ORIGINE);

  return (
    <div className={styles.bas}>
      <div className={styles.basGauche}>
        <Reveal delay={0.35} y={12}>
          <div className={styles.gardeBloc}>
            <p className={styles.gardeNote}>{garde ? FINALE.gardeConfirme : FINALE.guideCarnet}</p>
            <div className={styles.rangeeBoutons}>
              {/* Une seule action principale à la fois : « garder » d'abord, puis « Ouvrir mon carnet ». */}
              <SaveToNotebook slug={PIECE_SOUVENIR} className={garde ? "btn btn--ghost" : "btn btn--primary"} />
              <Link href="/carnet" className={`btn ${garde ? "btn--primary" : "btn--ghost"}`} id="souvenir-carnet">
                {FINALE.lienCarnet}
                <Icon name="arrow-right" size={18} />
              </Link>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.55} y={10}>
          <nav className={styles.liens} aria-label="Après le souvenir">
            <Link href="/plan" className={styles.lien}>
              <Icon name="arrow-left" size={16} />
              {FINALE.lienPlan}
            </Link>
            <button type="button" className={styles.lien} onClick={onRetourTrajet}>
              <Icon name="rotate" size={16} />
              {FINALE.retourTrajet}
            </button>
          </nav>
        </Reveal>
      </div>

      <Reveal delay={0.45} y={12} className={styles.basDroite}>
        <div className={styles.suggestion} role="group" aria-labelledby={suggestionId}>
          <p id={suggestionId} className={styles.suggestionTitre}>
            {FINALE.suggestion}
          </p>
          <p className={styles.suggestionNote}>{FINALE.suggestionNote}</p>
          <SaveToNotebook slug={PIECE_ORIGINE} className="btn btn--ghost btn--sm" />
          {origineGardee && <span className="sr-only">L’origine est dans votre carnet.</span>}
        </div>
      </Reveal>
    </div>
  );
}
