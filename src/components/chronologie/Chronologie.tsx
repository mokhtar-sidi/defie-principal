"use client";

import Link from "next/link";
import { useId, useMemo, useState, type CSSProperties } from "react";
import { SALLES, lienPiece, type Piece } from "@/data/collection";
import { Icon } from "@/components/ui/Icon";
import { StatusChip } from "@/components/ui/StatusChip";
import { Arcade } from "./Arcade";
import { Hud } from "./Hud";
import {
  APRES,
  AVANT,
  CHARNIERE,
  DEBUT,
  ENTREES,
  FIN,
  GRADUATIONS,
  libelleFiltre,
  repartirCotes,
  typo,
  type Cote,
  type FiltreSalle,
} from "./donnees";
import { useFrise } from "./useFrise";
import styles from "./Chronologie.module.css";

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
  const cotes = useMemo(() => repartirCotes(visibles), [visibles]);
  const annees = useMemo(() => visibles.map((p) => p.annee), [visibles]);

  const f = useFrise(annees);
  const n = visibles.length;
  const pluriel = n > 1 ? "s" : "";

  const rendre = (liste: Piece[]) =>
    liste.map((p) => (
      <Entree key={p.slug} piece={p} cote={cotes[p.slug]} visible={slugs.has(p.slug)} uid={uid} onFocusEntree={f.surFocus} />
    ));

  return (
    <div
      ref={f.refs.racine}
      className={styles.racine}
      data-mode={f.frise ? "frise" : "liste"}
      data-pret={f.pret ? "true" : undefined}
      style={{ "--debut": DEBUT, "--fin": FIN, "--charniere": CHARNIERE } as CSSProperties}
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
                <span className={styles.ligne}>De 2006</span> <span className={styles.ligne}>à 2046</span>
              </h1>
              <p className={styles.intro}>Jusqu’en 2026, des faits que l’on peut vérifier&nbsp;; au-delà, des futurs que nous avons imaginés.</p>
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
                  Toutes les salles
                </button>
                {SALLES.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    className={styles.onglet}
                    aria-pressed={filtre === s.slug}
                    onClick={() => setFiltre(s.slug)}
                  >
                    <Icon name={s.icone} size={18} />
                    {s.nom}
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
            </div>
          </div>

          <div ref={f.refs.piste} className={styles.piste}>
            {/* Axe : graduations de 2006 à 2046 (décoratif ; les années sont dans les entrées). */}
            <div className={styles.axe} aria-hidden="true">
              <span className={styles.axeDoc} />
              <span className={styles.axeImag} />
              <span className={styles.axeAnnees} />
              {GRADUATIONS.filter((a) => a !== CHARNIERE).map((a) => (
                <span key={a} className={styles.grad} style={{ "--annee": a } as CSSProperties}>
                  <i />
                  <b>{a}</b>
                </span>
              ))}
            </div>

            <section className={styles.periode} data-periode="documente" aria-labelledby={`${uid}-doc`}>
              <h2 id={`${uid}-doc`} className={styles.periodeTitre}>
                Histoire documentée
                <span className={styles.periodeDates}>
                  {DEBUT}–{CHARNIERE}
                </span>
              </h2>
              <ol className={styles.liste}>{rendre(AVANT)}</ol>
            </section>

            <div className={styles.charniere} style={{ "--annee": CHARNIERE } as CSSProperties}>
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
                  {CHARNIERE + 1}–{FIN}
                </span>
              </h2>
              <ol className={styles.liste}>{rendre(APRES)}</ol>
            </section>

            <div className={styles.fin}>
              <p className={styles.finTexte}>Les salles du musée racontent ces histoires de plus près.</p>
              <Link href="/plan" className={styles.finLien}>
                Explorer le musée
                <Icon name="arrow-right" size={20} />
              </Link>
            </div>
          </div>

          <Hud refs={f.hud} visibles={slugs} onAller={f.aller} onRail={f.surRail} />
        </div>
      </div>
    </div>
  );
}

/** Une entrée : bloc-étiquette encre (capitales, texte ivoire) relié à la frise par un trait fin. */
function Entree({
  piece,
  cote,
  visible,
  uid,
  onFocusEntree,
}: {
  piece: Piece;
  cote: Cote;
  visible: boolean;
  uid: string;
  onFocusEntree: (el: HTMLElement, annee: number) => void;
}) {
  const id = `${uid}-${piece.slug}`;
  return (
    <li
      className={styles.entree}
      data-entree=""
      data-annee={piece.annee}
      data-statut={piece.statut}
      data-salle={piece.salle}
      data-cote={cote}
      data-visible={visible}
      style={{ "--annee": piece.annee } as CSSProperties}
    >
      <Link
        href={lienPiece(piece.slug, "chronologie")}
        className={styles.lien}
        aria-labelledby={`${id}-annee ${id}-titre`}
        aria-describedby={`${id}-lieu ${id}-evenement ${id}-statut ${id}-source`}
        onFocus={(e) => {
          const li = e.currentTarget.closest("li");
          if (li) onFocusEntree(li, piece.annee);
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
          <span className={styles.meta}>
            <time id={`${id}-annee`} className={styles.annee} dateTime={String(piece.annee)}>
              {piece.annee}
            </time>
            <span id={`${id}-lieu`} className={styles.lieu}>
              {typo(piece.lieu)}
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
            <span id={`${id}-source`} className={styles.source}>
              {piece.source ? typo(`Source : ${piece.source.organisme}`) : "Imaginé par l’Équipe 404"}
            </span>
          </span>
          <Icon name="arrow-up-right" size={18} className={styles.fleche} />
        </span>
      </Link>
    </li>
  );
}
