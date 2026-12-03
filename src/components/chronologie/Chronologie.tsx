"use client";

import Link from "next/link";
import { useId, useMemo, useState, type CSSProperties } from "react";
import { SALLES, lienPiece, type Piece } from "@/data/collection";
import { Icon } from "@/components/ui/Icon";
import { Picto } from "@/components/ui/Picto";
import { StatusChip } from "@/components/ui/StatusChip";
import { Arcade } from "./Arcade";
import { Hud } from "./Hud";
import {
  APRES,
  AVANT,
  CHARNIERE,
  DEBUT,
  DEBUT_APRES,
  DEBUT_AVANT,
  ENTREES,
  FIN,
  FIN_APRES,
  FIN_AVANT,
  NB_PAR_SALLE,
  disposer,
  libelleFiltre,
  nomCourt,
  typo,
  type FiltreSalle,
  type Placement,
} from "./donnees";
import { useFrise } from "./useFrise";
import styles from "./Chronologie.module.css";

/** Mise en page « toutes les salles » : donne leur place aux entrées écartées par un filtre (elles y réapparaissent). */
const COMPLETE = disposer(ENTREES);

/**
 * Écran 3 — « De 2006 à 2046 ».
 * Un seul DOM, deux mises en page : liste verticale (rendu serveur, téléphone, réduction des animations)
 * et frise horizontale épinglée (ordinateur, voir useFrise). Les entrées sont de vrais liens, dans l'ordre chronologique.
 */
export function Chronologie() {
  const uid = useId();
  const [filtre, setFiltre] = useState<FiltreSalle>("toutes");

  const visibles = useMemo(() => ENTREES.filter((p) => filtre === "toutes" || p.salle === filtre), [filtre]);
  const slugs = useMemo(() => new Set(visibles.map((p) => p.slug)), [visibles]);
  const dispo = useMemo(() => disposer(visibles), [visibles]);
  /** Première pièce affichée de chaque année : seule elle porte l'année sur le fil (liste verticale). */
  const premiers = useMemo(() => {
    const s = new Set<string>();
    let derniere = -1;
    for (const p of visibles) {
      if (p.annee !== derniere) s.add(p.slug);
      derniere = p.annee;
    }
    return s;
  }, [visibles]);

  const f = useFrise(dispo);
  const n = visibles.length;
  const pluriel = n > 1 ? "s" : "";

  const rendre = (liste: Piece[]) =>
    liste.map((p) => (
      <Entree
        key={p.slug}
        piece={p}
        placement={dispo.placements[p.slug] ?? COMPLETE.placements[p.slug]}
        visible={slugs.has(p.slug)}
        premier={premiers.has(p.slug)}
        uid={uid}
        onFocusEntree={f.surFocus}
      />
    ));

  return (
    <div
      ref={f.refs.racine}
      className={styles.racine}
      data-mode={f.frise ? "frise" : "liste"}
      data-pret={f.pret ? "true" : undefined}
      style={{ "--total": dispo.total, "--uh": dispo.charniere } as CSSProperties}
    >
      <div ref={f.refs.scene} className={styles.scene}>
        {/* Décor : sol ivoire, lumière sable → lumière indigo, arcades au trait, grain. */}
        <div className={styles.fond} aria-hidden="true">
          <div className={styles.murChaud} />
          <div ref={f.refs.murFroid} className={styles.murFroid} />
          <Arcade ref={f.refs.arcade} />
          <div className={styles.grain} />
        </div>

        <div className={styles.corps}>
          <div className={styles.entete}>
            <div ref={f.refs.tete} className={styles.tete}>
              <p className={styles.marque}>Chronologie</p>
              <h1 className={styles.titre}>
                <span className={styles.ligne}>De {DEBUT}</span> <span className={styles.ligne}>à {FIN}</span>
              </h1>
              <p className={styles.intro}>
                Jusqu’en {FIN_AVANT}, des réussites que l’on peut vérifier&nbsp;; après la charnière de {CHARNIERE}, des futurs que nous avons
                imaginés.
              </p>
              <ul className={`${styles.legende} on-paper`} aria-label="Légende des statuts">
                <li>
                  <StatusChip statut="documente" className={styles.puceLegende} />
                  <span>Un fait, avec sa source.</span>
                </li>
                <li>
                  <StatusChip statut="imagine" className={styles.puceLegende} />
                  <span>Un futur possible, sans source.</span>
                </li>
              </ul>
              <p className={styles.indice} aria-hidden="true">
                <span>Faites défiler pour avancer dans le temps</span>
                <Icon name="arrow-right" size={18} />
              </p>
            </div>

            <div className={styles.filtres}>
              <p id={`${uid}-filtre`} className={styles.filtresTitre}>
                Filtrer par salle
              </p>
              <div className={styles.onglets} role="group" aria-labelledby={`${uid}-filtre`}>
                <button type="button" className={styles.onglet} aria-pressed={filtre === "toutes"} onClick={() => setFiltre("toutes")}>
                  <span>Toutes les salles</span>
                  <span className={styles.nb} aria-hidden="true">
                    {ENTREES.length}
                  </span>
                  <span className="sr-only"> ({ENTREES.length} pièces)</span>
                </button>
                {SALLES.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    className={styles.onglet}
                    title={s.titre}
                    aria-pressed={filtre === s.slug}
                    onClick={() => setFiltre(s.slug)}
                  >
                    <Icon name={s.icone} size={18} />
                    <span>{nomCourt(s.slug)}</span>
                    <span className={styles.nb} aria-hidden="true">
                      {NB_PAR_SALLE[s.slug]}
                    </span>
                    <span className="sr-only"> ({NB_PAR_SALLE[s.slug]} pièces)</span>
                  </button>
                ))}
              </div>
              <p className={styles.compteur} role="status" aria-live="polite" aria-atomic="true">
                <span aria-hidden="true">
                  <strong>{n}</strong> pièce{pluriel}
                </span>
                <span className="sr-only">
                  {n} pièce{pluriel} affichée{pluriel}, {libelleFiltre(filtre)}.
                </span>
              </p>
              <a href="#chrono-suite" className={styles.passer}>
                Passer la frise
              </a>
            </div>
          </div>

          <div ref={f.refs.piste} className={styles.piste}>
            {/* Axe : ligne de temps pleine avant la charnière, en tirets après ; graduations décennales (décoratif). */}
            <div className={styles.axe} aria-hidden="true">
              <span className={styles.axeDoc} />
              <span className={styles.axeImag} />
              {dispo.graduations
                .filter((g) => g.annee !== CHARNIERE)
                .map((g) => (
                  <span key={g.annee} className={styles.grad} style={{ "--u": g.u } as CSSProperties}>
                    <i />
                    <b>{g.annee}</b>
                  </span>
                ))}
            </div>

            <section className={styles.periode} data-periode="documente" aria-labelledby={`${uid}-doc`}>
              <h2 id={`${uid}-doc`} className={styles.periodeTitre}>
                Histoire documentée
                <span className={styles.periodeDates}>
                  {DEBUT_AVANT}–{FIN_AVANT}
                </span>
              </h2>
              <ol className={styles.liste}>{rendre(AVANT)}</ol>
            </section>

            <div className={styles.charniere}>
              <span className={styles.charniereTrait} aria-hidden="true" />
              <span className={styles.losange} aria-hidden="true" />
              <div className={styles.charniereBloc}>
                <p className={styles.charniereEtiquette}>Charnière</p>
                <p className={styles.charniereTitre}>{CHARNIERE}&nbsp;· aujourd’hui</p>
              </div>
              <p className={styles.charniereNote}>L’histoire documentée laisse place aux futurs imaginés.</p>
            </div>

            <section className={styles.periode} data-periode="imagine" aria-labelledby={`${uid}-img`}>
              <h2 id={`${uid}-img`} className={styles.periodeTitre}>
                Futurs imaginés
                <span className={styles.periodeDates}>
                  {DEBUT_APRES}–{FIN_APRES}
                </span>
              </h2>
              <ol className={styles.liste}>{rendre(APRES)}</ol>
            </section>

            <div className={styles.fin}>
              <p className={styles.finTexte}>Les salles du musée racontent ces histoires de plus près.</p>
              <Link id="chrono-suite" href="/plan" className={styles.finLien} onFocus={f.surFocusFin}>
                Explorer le musée
                <Icon name="arrow-right" size={20} />
              </Link>
            </div>
          </div>

          <Hud refs={f.hud} dispo={dispo} onAller={f.aller} onRail={f.surRail} />
        </div>
      </div>
    </div>
  );
}

/** Une entrée : bloc-étiquette encre (capitales, texte ivoire) relié à la frise par un trait fin. */
function Entree({
  piece,
  placement,
  visible,
  premier,
  uid,
  onFocusEntree,
}: {
  piece: Piece;
  placement: Placement;
  visible: boolean;
  premier: boolean;
  uid: string;
  onFocusEntree: (el: HTMLElement, u: number) => void;
}) {
  const id = `${uid}-${piece.slug}`;
  const decrit = [`${id}-lieu`, `${id}-evenement`, `${id}-statut`, piece.source ? `${id}-source` : null].filter(Boolean).join(" ");
  return (
    <li
      className={styles.entree}
      data-entree=""
      data-slug={piece.slug}
      data-annee={piece.annee}
      data-statut={piece.statut}
      data-salle={piece.salle}
      data-cote={placement.cote}
      data-visible={visible}
      data-repete={visible && !premier ? "true" : undefined}
      style={{ "--u": placement.u } as CSSProperties}
    >
      <Link
        href={lienPiece(piece.slug, "chronologie")}
        className={styles.lien}
        aria-labelledby={`${id}-annee ${id}-titre`}
        aria-describedby={decrit}
        onFocus={(e) => {
          const li = e.currentTarget.closest("li");
          if (li) onFocusEntree(li, placement.u);
        }}
      >
        <span className={styles.repere} aria-hidden="true">
          <span className={styles.tige} />
          <span className={styles.noeud} />
        </span>
        <span className={styles.anneeFil} aria-hidden="true">
          {piece.annee}
        </span>
        <span className={styles.etiquette} data-carte="">
          <span className={styles.cap}>
            <Picto slug={piece.slug} size={40} className={styles.picto} />
            <span className={styles.meta}>
              <time id={`${id}-annee`} className={styles.annee} dateTime={String(piece.annee)}>
                {piece.annee}
              </time>
              <span id={`${id}-lieu`} className={styles.lieu}>
                {typo(piece.lieu)}
              </span>
            </span>
          </span>
          <span id={`${id}-titre`} className={styles.titreEtiquette}>
            {typo(piece.titreCourt)}
          </span>
          <span id={`${id}-evenement`} className={styles.evenement}>
            {typo(piece.evenement)}
          </span>
          <span className={styles.pied}>
            <span id={`${id}-statut`}>
              <StatusChip statut={piece.statut} className={styles.statut} />
            </span>
            {piece.source ? (
              <span id={`${id}-source`} className={styles.source}>
                {typo(`Source : ${piece.source.organisme}`)}
              </span>
            ) : null}
          </span>
          <Icon name="arrow-up-right" size={18} className={styles.fleche} />
        </span>
      </Link>
    </li>
  );
}
