"use client";

/**
 * Le vol de 2006 à 2046 : un avion remorque une banderole qui annonce l'invention de l'année, et sous lui
 * le monde change. Le défilement de la page fait avancer l'avion ; il n'est jamais détourné.
 *
 * À l'écran : la scène (plein écran), une seule ligne de texte, « En savoir plus » (récit, animation
 * explicative, sources), le rail des années. Dans le document : une vraie section par année (ancre #aAAAA,
 * titre, ligne) pour le clavier, les lecteurs d'écran et le référencement.
 */
import { Canvas } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Chapitre } from "@/data/frise-base";
import type { Langue } from "@/i18n/config";
import { DICTIONNAIRES } from "@/i18n/dictionnaires";
import { Ecran } from "@/components/frise/Ecran";
import { SCENES } from "@/components/frise/scenes";
import type { Etape } from "./monde";
import type { Pilotage } from "./scene/Scene";
import s from "./Vol.module.css";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

export function Vol({ langue, etapes, chapitres }: { langue: Langue; etapes: Etape[]; chapitres: Chapitre[] }) {
  const d = DICTIONNAIRES[langue];
  const pilotage = useRef<Pilotage>({ cible: -0.6, reduit: false });
  const [i, setI] = useState(0);
  const [depart, setDepart] = useState(false);
  const [detail, setDetail] = useState<number | null>(null);
  const [pret, setPret] = useState(false);
  const dialogue = useRef<HTMLDialogElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);

  /* défilement → progression : chaque section d'année fait une hauteur d'écran */
  useEffect(() => {
    pilotage.current.reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lire = () => {
      const h = window.innerHeight;
      const premiere = sections.current[0];
      if (!premiere) return;
      const debut = premiere.offsetTop - h * 0.5;
      const sEtape = (window.scrollY - debut) / h - 0.5;
      pilotage.current.cible = Math.max(-0.6, Math.min(etapes.length - 1, sEtape));
      setDepart(window.scrollY > h * 0.25);
    };
    lire();
    window.addEventListener("scroll", lire, { passive: true });
    window.addEventListener("resize", lire);
    return () => {
      window.removeEventListener("scroll", lire);
      window.removeEventListener("resize", lire);
    };
  }, [etapes.length]);

  const onEtape = useCallback((k: number) => setI(k), []);
  const etape = etapes[i];
  const chapitre = chapitres.find((c) => c.annee === etape.annee) ?? null;
  const ouvert = detail !== null ? chapitres.find((c) => c.annee === etapes[detail].annee) ?? null : null;

  useEffect(() => {
    const dlg = dialogue.current;
    if (!dlg) return;
    if (ouvert && !dlg.open) dlg.showModal();
    if (!ouvert && dlg.open) dlg.close();
  }, [ouvert]);

  return (
    <>
      <div className={s.scene} aria-hidden="true" data-pret={pret}>
        <Canvas
          shadows
          dpr={[1, 1.25]}
          camera={{ fov: 55, near: 0.3, far: 4500, position: [0, 20, 200] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={() => setPret(true)}
        >
          <Scene etapes={etapes} pilotage={pilotage} onEtape={onEtape} />
        </Canvas>
      </div>

      {/* ouverture, au-dessus du vol ; s'efface au premier défilement */}
      <header className={s.ouverture} data-parti={depart}>
        <p className={s.surtitre}>{d.ui.surtitre}</p>
        <h1 className={s.h1}>
          2006 <span aria-hidden="true">→</span> 2046
        </h1>
        <p className={s.premisse}>{d.ui.premisse}</p>
        <p className={s.indice} aria-hidden="true">
          {d.ui.defiler}
        </p>
      </header>

      {/* la ligne unique et « En savoir plus » */}
      <div className={s.legende} data-visible={depart} aria-live="polite">
        <p className={s.ligne}>
          <span className={s.annee}>{etape.annee}</span>
          <span>{etape.ligne}</span>
        </p>
        {chapitre && (
          <button type="button" className={s.plus} onClick={() => setDetail(i)}>
            {d.ui.enSavoirPlus}
          </button>
        )}
      </div>

      {/* rail des années */}
      <nav className={s.rail} aria-label={d.ui.annees}>
        <ol>
          {etapes.map((e, k) => (
            <li key={e.annee}>
              <a href={`#a${e.annee}`} aria-current={k === i && depart ? "true" : undefined}>
                {e.annee}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* le document : une section par année, qui donne aussi sa longueur au défilement */}
      <div className={s.piste}>
        {etapes.map((e, k) => (
          <section key={e.annee} id={`a${e.annee}`} ref={(el) => void (sections.current[k] = el)} className={s.etape} aria-labelledby={`t${e.annee}`}>
            <h2 id={`t${e.annee}`} className="sr-only">
              {e.annee} – {e.banderole}
            </h2>
            <p className="sr-only">{e.ligne}</p>
          </section>
        ))}
      </div>

      {/* le détail d'une année */}
      <dialog ref={dialogue} className={s.dialogue} onClose={() => setDetail(null)} aria-labelledby="detail-titre">
        {ouvert && (
          <article className={s.detail}>
            <header className={s.detailTete}>
              <p className={s.detailAnnee}>{ouvert.annee}</p>
              <p className={s.etiquette}>
                {d.ui.ecart(ouvert.annee - 2026)} {ouvert.ere === "futur" && <span className={s.imagine}>{d.ui.imagine}</span>}
              </p>
              <h2 id="detail-titre" className={s.detailTitre}>
                {ouvert.titre}
              </h2>
              <button type="button" className={s.fermer} onClick={() => setDetail(null)} aria-label={d.ui.fermer}>
                ×
              </button>
            </header>
            <div className={s.detailEcran}>
              <Ecran
                chapitre={ouvert}
                Scene={SCENES[ouvert.scene]}
                textes={d.scenes}
                libelles={{ pause: d.ui.pause, lecture: d.ui.lecture, pauseAnnee: d.ui.pauseAnnee(ouvert.annee), lectureAnnee: d.ui.lectureAnnee(ouvert.annee) }}
              />
            </div>
            {ouvert.objets.map((o) => (
              <section key={o.modele} className={s.objet}>
                <h3>{o.titre}</h3>
                <p>{o.recit}</p>
              </section>
            ))}
            {ouvert.references && (
              <ul className={s.refs} aria-label={d.ui.references(ouvert.annee)}>
                {ouvert.references.map((r) => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">
                      {r.organisme} — {r.titre}
                      <span className="sr-only"> {d.ui.nouvelOnglet}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {ouvert.inspiration && (
              <p className={s.inspiration}>
                <span>{d.ui.inspireDe}</span> {ouvert.inspiration}
              </p>
            )}
          </article>
        )}
      </dialog>
    </>
  );
}
