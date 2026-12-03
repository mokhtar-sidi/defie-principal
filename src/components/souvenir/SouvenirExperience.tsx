"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { IMAGES } from "@/data/story";
import {
  ANNONCE_FINALE,
  ANNONCE_RETROUVE,
  FINALE,
  LISTE_TITRE,
  REPERES,
  SURTITRE,
  type RepereNum,
} from "@/data/souvenir";
import { useQuality } from "@/lib/quality";
import { FinaleActions, PanelFinale, PanelOuverture, PanelReperes } from "./Panels";
import { PhotoStage } from "./PhotoStage";
import { SchemaDialog } from "./SchemaDialog";
import type { Phase, ReperId } from "./types";
import styles from "./Souvenir.module.css";

/**
 * Écran 6 — « La lumière est restée ».
 * croquis (cour dessinée) → clic « Retrouver le souvenir » → cour éclairée + trois repères (étiquettes encre)
 * → schéma de la batterie (dialogue) → finale : recadrage sur la porte et les fenêtres, décision de la gardienne,
 * sauvegarde dans le carnet.
 */
export function SouvenirExperience() {
  const { reducedMotion } = useQuality();
  const [phase, setPhase] = useState<Phase>("croquis");
  const [selected, setSelected] = useState<ReperId>(0);
  const [vus, setVus] = useState<number[]>([]);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [annonce, setAnnonce] = useState("");

  const frameRef = useRef<HTMLDivElement>(null);
  const tirageRef = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const declencheurRef = useRef<HTMLElement | null>(null);
  const focusParagrapheRef = useRef<HTMLParagraphElement>(null);
  const focusTitreRef = useRef<HTMLHeadingElement>(null);
  const refocaliser = useRef(false);

  // Après un changement de phase, le focus suit le nouveau contenu (le bouton cliqué disparaît).
  useEffect(() => {
    if (!refocaliser.current) return;
    refocaliser.current = false;
    (focusTitreRef.current ?? focusParagrapheRef.current)?.focus({ preventScroll: true });
  }, [phase]);

  // Sur petit écran, remet le tirage ET le nouveau contenu dans la fenêtre (le tirage est épinglé sur téléphone).
  const cadrer = useCallback(() => {
    const tirage = tirageRef.current;
    const col = colRef.current;
    const frame = frameRef.current;
    if (!tirage || !col || !frame) return;
    const comportement: ScrollBehavior = reducedMotion ? "auto" : "smooth";
    const epingle = getComputedStyle(tirage).position === "sticky";
    if (epingle) {
      const haut = tirage.getBoundingClientRect().bottom + 12;
      const top = col.getBoundingClientRect().top;
      if (top < haut - 4 || top > window.innerHeight * 0.65) {
        window.scrollTo({ top: window.scrollY + top - haut, behavior: comportement });
      }
      return;
    }
    const r = frame.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight) {
      frame.scrollIntoView({ behavior: comportement, block: "start" });
    }
  }, [reducedMotion]);

  const retrouver = () => {
    refocaliser.current = true;
    setPhase("retrouve");
    setAnnonce(ANNONCE_RETROUVE);
  };

  const choisir = (id: RepereNum, el: HTMLButtonElement) => {
    declencheurRef.current = el;
    setVus((v) => (v.includes(id) ? v : [...v, id]));
    const repere = REPERES[id - 1];
    if (repere.ouvreSchema) {
      // le repère du local technique ouvre le schéma
      setSelected(id);
      setSchemaOpen(true);
      setAnnonce(repere.detail);
      return;
    }
    const retire = selected === id;
    setSelected(retire ? 0 : id);
    setAnnonce(retire ? "" : repere.detail);
  };

  const voirFinale = () => {
    refocaliser.current = true;
    setPhase("finale");
    setSelected(0);
    setAnnonce(ANNONCE_FINALE);
    cadrer();
  };

  const retourTrajet = () => {
    refocaliser.current = true;
    setPhase("retrouve");
    setAnnonce(`${LISTE_TITRE} : les repères sont de nouveau visibles.`);
    cadrer();
  };

  const revoirCroquis = () => {
    refocaliser.current = true;
    setPhase("croquis");
    setSelected(0);
    setAnnonce("Le souvenir redevient un croquis.");
  };

  return (
    <div className={styles.root} data-phase={phase} data-motion={reducedMotion ? "reduit" : "ok"}>
      <div className={styles.mur}>
        <div className={styles.interieur}>
          <Reveal as="header" className={styles.intro} y={14}>
            <p className="eyebrow">{SURTITRE}</p>
            <h1 className={styles.titre}>
              La lumière est <em>restée</em>
            </h1>
          </Reveal>

          <div className={styles.rangee}>
            <div className={styles.tirage} ref={tirageRef}>
              <PhotoStage phase={phase} selected={selected} schemaOpen={schemaOpen} onPick={choisir} frameRef={frameRef} />
            </div>

            <div className={styles.col} data-phase={phase} ref={colRef}>
              {phase === "croquis" && <PanelOuverture focusRef={focusParagrapheRef} onRetrouver={retrouver} />}
              {phase === "retrouve" && (
                <PanelReperes
                  focusRef={focusTitreRef}
                  selected={selected}
                  vus={vus}
                  schemaOpen={schemaOpen}
                  onPick={choisir}
                  onFinale={voirFinale}
                  onCroquis={revoirCroquis}
                />
              )}
              {phase === "finale" && <PanelFinale focusRef={focusTitreRef} />}
            </div>

            {phase === "finale" && <FinaleActions onRetourTrajet={retourTrajet} />}
          </div>
        </div>
      </div>

      {/* Annonce vocale des changements d'état (poli, jamais intrusif) */}
      <p className="sr-only" role="status" aria-live="polite" id="souvenir-annonce">
        {annonce}
      </p>

      <SchemaDialog
        open={schemaOpen}
        onClose={() => {
          setSchemaOpen(false);
        }}
        returnFocusRef={declencheurRef}
      />

      {/* Sans JavaScript : la cour éclairée, les trois repères et la phrase de la gardienne restent lisibles. */}
      <noscript>
        <style>{`[data-souvenir-js]{display:none!important}`}</style>
        <section className={styles.sansJs} aria-labelledby="souvenir-nojs-titre">
          <h2 id="souvenir-nojs-titre">{LISTE_TITRE}</h2>
          <img src={IMAGES.courEclairee.src} width={IMAGES.courEclairee.width} height={IMAGES.courEclairee.height} alt={IMAGES.courEclairee.alt} />
          <ol>
            {REPERES.map((r) => (
              <li key={r.id}>
                {r.legende}. {r.detail}
              </li>
            ))}
          </ol>
          <blockquote>
            <p>
              «&nbsp;{FINALE.citation}&nbsp;» — {FINALE.signature} ({FINALE.mention})
            </p>
          </blockquote>
          <p>
            <strong>{FINALE.question}</strong> {FINALE.reponse}
          </p>
          <p>
            <Link href="/carnet">{FINALE.lienCarnet}</Link> · <Link href="/plan">{FINALE.lienPlan}</Link>
          </p>
        </section>
      </noscript>
    </div>
  );
}

