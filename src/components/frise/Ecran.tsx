"use client";

/**
 * Écran d'un chapitre : la scène animée dans un cadre 16:9, comme une courte vidéo en boucle.
 *  - démarre seulement quand l'écran est vu à 60 % au moins, et repart du début à chaque retour ;
 *  - boucle tant qu'il reste visible (courte pause entre deux tours) ; s'arrête hors de l'écran ;
 *  - un bouton Pause / Lecture arrête la boucle (WCAG 2.2.2 : tout mouvement qui dure doit pouvoir s'arrêter) ;
 *  - toucher une scène interactive repousse le tour suivant : la boucle n'interrompt pas le visiteur ;
 *  - réduction des animations : image finale, sans boucle ni bouton.
 * La scène est décrite par l'accroche du chapitre (role="img") ; ses éventuels boutons restent accessibles.
 */
import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { Chapitre } from "@/data/frise-base";
import type { TextesScenes } from "@/i18n/dictionnaires";
import type { SceneProps } from "./scenes/types";
import a from "./anim.module.css";
import s from "./Ecran.module.css";

/** Seuils de visibilité : on démarre à 60 %, on s'arrête sous 15 % (hystérésis : pas d'à-coups en bord d'écran). */
const VU = 0.6;
const PERDU = 0.15;
/** Pause entre deux tours de boucle, et délai accordé après un geste du visiteur (ms). */
const ENTRACTE = 1400;
const APRES_GESTE = 6000;

interface Props {
  chapitre: Chapitre;
  Scene: ComponentType<SceneProps>;
  /** Textes montrés dans les animations, dans la langue de la page. */
  textes: TextesScenes;
  libelles: { pause: string; lecture: string; pauseAnnee: string; lectureAnnee: string };
}

export function Ecran({ chapitre, Scene, textes, libelles }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vu = useRef(false);
  const [visible, setVisible] = useState(false);
  const [pause, setPause] = useState(false);
  const [prise, setPrise] = useState(0);
  const [geste, setGeste] = useState(0);
  const lecture = visible && !pause;

  /* visibilité, avec hystérésis ; chaque retour à l'écran repart du début */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const r = e.intersectionRatio;
        if (r >= VU && !vu.current) {
          vu.current = true;
          setPrise((p) => p + 1);
          setVisible(true);
        } else if (r <= PERDU && vu.current) {
          vu.current = false;
          setVisible(false);
        }
      },
      { threshold: [0, PERDU, VU, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* boucle : un tour = durée de la scène + entracte (ou plus, si le visiteur vient d'agir) */
  useEffect(() => {
    if (!lecture || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const attente = geste ? APRES_GESTE : chapitre.duree * 1000 + ENTRACTE;
    const id = window.setTimeout(() => {
      setGeste(0);
      setPrise((p) => p + 1);
    }, attente);
    return () => window.clearTimeout(id);
  }, [lecture, prise, geste, chapitre.duree]);

  const ton = chapitre.ciel;

  return (
    <div
      ref={ref}
      className={`${a.ecran} ${s.ecran}`}
      data-etat={lecture ? "lecture" : "attente"}
      data-ton={ton}
      style={{ "--duree": `${chapitre.duree}s` } as CSSProperties}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button") && !(e.target as HTMLElement).closest(`.${s.commande}`)) setGeste((g) => g + 1);
      }}
    >
      <div className={s.toile} key={prise}>
        <Scene accroche={chapitre.accroche} t={textes} />
        <span className={s.barre} aria-hidden="true" />
      </div>
      <button
        type="button"
        className={s.commande}
        aria-pressed={pause}
        aria-label={pause ? libelles.lectureAnnee : libelles.pauseAnnee}
        onClick={() => {
          if (pause) setPrise((p) => p + 1); // reprise : on repart du début de la scène
          setPause((p) => !p);
        }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          {pause ? <path d="M7 5l12 7-12 7z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
        </svg>
        {pause ? libelles.lecture : libelles.pause}
      </button>
    </div>
  );
}
