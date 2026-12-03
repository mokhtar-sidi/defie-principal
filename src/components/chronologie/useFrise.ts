"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import { CHARNIERE, anneeAu, type Disposition } from "./donnees";

/**
 * Frise épinglée : ordinateur, fenêtre assez haute ET sans réduction des animations.
 * Sinon (téléphone, sans JS, réduction des animations) : liste chronologique verticale, rendue côté serveur.
 */
export const QUERY_FRISE = "(min-width: 961px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";

/** Pixels de défilement vertical pour un pixel de panoramique horizontal (< 1 : la frise avance plus vite que la molette). */
const RATIO = 0.6;
/** Tolérance (en largeurs de carte) pour décider qu'on est « sur » un repère. */
const EPS = 0.08;
/** Une entrée est « courante » quand son repère est à moins de cet écart (en largeurs de carte) du centre. */
const ECART_COURANT = 0.34;
/** Demi-largeur (en largeurs de carte) du fondu sable → indigo autour de la charnière. */
const FONDU = 2.4;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const LIBELLE_PERIODE = {
  documente: "Histoire documentée",
  charniere: `${CHARNIERE} · aujourd’hui`,
  imagine: "Futurs imaginés",
} as const;

/**
 * Orchestre la frise horizontale : détection du mode, épinglage GSAP (ScrollTrigger, `gsap.matchMedia`),
 * parallaxe, bandeau d'année, entrée « courante », navigation Précédent/Suivant, glisser sur la règle,
 * et accessibilité (un focus clavier hors de la fenêtre fait défiler la page jusqu'à l'entrée).
 * Les positions viennent de `disposition` (en largeurs de carte) : progression p ↔ position p × total.
 */
export function useFrise(disposition: Disposition) {
  const [frise, setFrise] = useState(false);
  const [pret, setPret] = useState(false);

  const racine = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const piste = useRef<HTMLDivElement>(null);
  const tete = useRef<HTMLDivElement>(null);
  const murFroid = useRef<HTMLDivElement>(null);
  const arcade = useRef<HTMLDivElement>(null);
  const hudRacine = useRef<HTMLDivElement>(null);
  const hudAnnee = useRef<HTMLSpanElement>(null);
  const hudPeriode = useRef<HTMLSpanElement>(null);
  const hudRail = useRef<HTMLDivElement>(null);
  const btnPrec = useRef<HTMLButtonElement>(null);
  const btnSuiv = useRef<HTMLButtonElement>(null);
  const titrePrec = useRef<HTMLSpanElement>(null);
  const titreSuiv = useRef<HTMLSpanElement>(null);

  const declencheur = useRef<ScrollTrigger | null>(null);
  const dispo = useRef<Disposition>(disposition);
  const geometrie = useRef({ total: -1, charniere: -1 });
  const majHud = useRef<() => void>(() => {});

  /** Marque « déjà vues » les entrées présentes à l'écran au moment de la bascule (pas de clignotement). */
  const marquerVus = useCallback((enFrise: boolean) => {
    const el = racine.current;
    if (!el) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    el.querySelectorAll<HTMLElement>("[data-entree]").forEach((e) => {
      const r = e.getBoundingClientRect();
      const dansLaVue = enFrise ? r.left < w && r.right > 0 : r.top < h && r.bottom > 0;
      if (dansLaVue) e.dataset.vu = "true";
    });
  }, []);

  /* 1 ─ Mode : frise (ordinateur) ou liste (tout le reste). Le rendu serveur est toujours la liste. */
  useEffect(() => {
    const mq = window.matchMedia(QUERY_FRISE);
    const sync = () => {
      if (!mq.matches) {
        marquerVus(false);
        setPret(true);
      }
      setFrise(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [marquerVus]);

  /* 2 ─ Mise en page : à chaque changement de filtre, on resynchronise les repères et, si la longueur de la frise
         a changé, on recalcule l'épinglage et on revient au début de la frise. */
  useEffect(() => {
    dispo.current = disposition;
    const g = geometrie.current;
    const st = declencheur.current;
    if (st && (g.total !== disposition.total || g.charniere !== disposition.charniere)) {
      g.total = disposition.total;
      g.charniere = disposition.charniere;
      ScrollTrigger.refresh();
      window.scrollTo({ top: st.start, behavior: "instant" });
    }
    majHud.current();
  }, [disposition]);

  /** Fait défiler la page jusqu'à la progression `p` (0..1) de la frise épinglée. */
  const allerA = useCallback((p: number, comportement: ScrollBehavior) => {
    const st = declencheur.current;
    if (!st) return;
    window.scrollTo({ top: st.start + clamp(p, 0, 1) * (st.end - st.start), behavior: comportement });
  }, []);

  /** Position `u` (largeurs de carte) → progression 0..1. */
  const progressionDe = useCallback((u: number) => u / Math.max(dispo.current.total, 0.0001), []);

  /* 3 ─ Épinglage + panoramique + parallaxe (GSAP ScrollTrigger, via gsap.matchMedia). */
  useGSAP(
    () => {
      if (!frise) return;
      const sceneEl = scene.current;
      const pisteEl = piste.current;
      const racineEl = racine.current;
      if (!sceneEl || !pisteEl || !racineEl) return;

      let annule = false;
      const mm = gsap.matchMedia();
      mm.add(QUERY_FRISE, () => {
        const cibles = [pisteEl, tete.current].filter((e): e is HTMLDivElement => !!e);
        const distance = () => Math.max(1, pisteEl.offsetWidth - sceneEl.clientWidth);

        const entrees = Array.from(pisteEl.querySelectorAll<HTMLElement>("[data-entree]"));
        let derniereAnnee = -1;
        let dernierePeriode = "";
        let dernierFond = -1;
        let courant: HTMLElement | null = null;

        const tl = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          scrollTrigger: {
            trigger: sceneEl,
            start: "top top",
            end: () => `+=${Math.round(distance() * RATIO)}`,
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        // La frise (et l'introduction) défilent à pleine vitesse ; l'arcade, plus loin, à ~50 %.
        tl.fromTo(cibles, { x: 0 }, { x: () => -distance() }, 0);
        if (arcade.current) tl.fromTo(arcade.current, { x: 0 }, { x: () => -distance() * 0.5 }, 0);

        /** Précédent / Suivant : actifs seulement s'il reste un repère de ce côté, et titrés (« 2012 · Le boson de Higgs »). */
        const voisins = { prec: "\u0000", suiv: "\u0000" };
        const ecrireVoisin = (
          cote: "prec" | "suiv",
          libelle: string | undefined,
          bouton: HTMLButtonElement | null,
          titre: HTMLSpanElement | null,
        ) => {
          const texte = libelle ?? "";
          if (texte === voisins[cote]) return;
          voisins[cote] = texte;
          const sens = cote === "prec" ? "précédent" : "suivant";
          bouton?.setAttribute("aria-disabled", String(libelle === undefined));
          bouton?.setAttribute("aria-label", texte ? `Repère ${sens} : ${texte}` : `Repère ${sens}`);
          if (titre) titre.textContent = texte;
        };
        const boutons = (uc: number) => {
          const liste = dispo.current.arrets;
          let avant: string | undefined;
          let apres: string | undefined;
          for (const r of liste) {
            if (r.u < uc - EPS) avant = r.libelle;
            else if (apres === undefined && r.u > uc + EPS) apres = r.libelle;
          }
          ecrireVoisin("prec", avant, btnPrec.current, titrePrec.current);
          ecrireVoisin("suiv", apres, btnSuiv.current, titreSuiv.current);
        };

        const maj = () => {
          const d = dispo.current;
          const p = tl.progress();
          const uc = p * Math.max(d.total, 0.0001);
          const annee = anneeAu(d.courbe, uc);
          const entier = Math.round(annee);
          if (hudAnnee.current && entier !== derniereAnnee) {
            hudAnnee.current.textContent = String(entier);
            derniereAnnee = entier;
          }
          const periode = Math.abs(annee - CHARNIERE) < 0.5 ? "charniere" : annee < CHARNIERE ? "documente" : "imagine";
          if (periode !== dernierePeriode) {
            dernierePeriode = periode;
            if (hudRacine.current) hudRacine.current.dataset.periode = periode;
            if (hudPeriode.current) hudPeriode.current.textContent = LIBELLE_PERIODE[periode];
          }
          hudRail.current?.style.setProperty("--p", p.toFixed(4));

          // Lumière : sable → indigo en franchissant la charnière (fondu centré sur elle, courbe douce).
          if (murFroid.current) {
            const t = clamp((uc - (d.charniere - FONDU)) / (2 * FONDU), 0, 1);
            const fond = Math.round(t * t * (3 - 2 * t) * 1000) / 1000;
            if (fond !== dernierFond) {
              dernierFond = fond;
              murFroid.current.style.opacity = String(fond);
            }
          }

          // Entrée « courante » : la plus proche du repère central, si son repère en est assez près.
          let meilleur: HTMLElement | null = null;
          let ecart = ECART_COURANT;
          for (const el of entrees) {
            if (el.dataset.visible !== "true") continue;
            const pl = d.placements[el.dataset.slug ?? ""];
            if (!pl) continue;
            const e = Math.abs(pl.u - uc);
            if (e < ecart) {
              ecart = e;
              meilleur = el;
            }
          }
          if (meilleur !== courant) {
            courant?.removeAttribute("data-courant");
            meilleur?.setAttribute("data-courant", "true");
            courant = meilleur;
          }
          boutons(uc);
        };

        tl.eventCallback("onUpdate", maj);
        declencheur.current = tl.scrollTrigger ?? null;
        majHud.current = maj;
        geometrie.current = { total: dispo.current.total, charniere: dispo.current.charniere };
        maj();

        // Les polices peuvent décaler la mise en page : on recalcule une fois qu'elles sont prêtes.
        document.fonts?.ready.then(() => {
          if (!annule) ScrollTrigger.refresh();
        });

        marquerVus(true);
        setPret(true);

        return () => {
          courant?.removeAttribute("data-courant");
          if (murFroid.current) murFroid.current.style.opacity = "";
          declencheur.current = null;
          majHud.current = () => {};
        };
      });

      return () => {
        annule = true;
        mm.revert();
      };
    },
    { scope: racine, dependencies: [frise], revertOnUpdate: true },
  );

  /* 4 ─ Apparition des entrées quand elles entrent dans la fenêtre (liste : en bas ; frise : sur les côtés). */
  useEffect(() => {
    const el = racine.current;
    if (!el || !pret) return;
    const io = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          if (!r.isIntersecting) continue;
          (r.target as HTMLElement).dataset.vu = "true";
          io.unobserve(r.target);
        }
      },
      frise
        ? { root: scene.current, rootMargin: "0px -6% 0px -2%", threshold: 0 }
        : { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0 },
    );
    el.querySelectorAll<HTMLElement>("[data-entree]:not([data-vu])").forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [frise, pret]);

  /** Précédent / Suivant : se centrer sur le repère voisin (entrée visible ou charnière). */
  const aller = useCallback(
    (sens: 1 | -1) => {
      const st = declencheur.current;
      if (!st) return;
      const d = dispo.current;
      const uc = st.progress * Math.max(d.total, 0.0001);
      const cible =
        sens > 0 ? d.arrets.find((r) => r.u > uc + EPS) : [...d.arrets].reverse().find((r) => r.u < uc - EPS);
      if (cible) allerA(progressionDe(cible.u), "smooth");
    },
    [allerA, progressionDe],
  );

  /** Focus clavier sur une entrée hors de la fenêtre visible : on amène la frise jusqu'à elle (jamais inatteignable). */
  const surFocus = useCallback(
    (el: HTMLElement, u: number) => {
      const sceneEl = scene.current;
      if (!declencheur.current || !sceneEl) return;
      const etiquette = el.querySelector<HTMLElement>("[data-carte]") ?? el;
      const r = etiquette.getBoundingClientRect();
      const c = sceneEl.getBoundingClientRect();
      const marge = 56;
      if (r.left >= c.left + marge && r.right <= c.right - marge) return;
      allerA(progressionDe(u), "instant");
    },
    [allerA, progressionDe],
  );

  /** Focus sur le lien final (après la dernière pièce) : la frise va jusqu'au bout. */
  const surFocusFin = useCallback(() => {
    if (declencheur.current) allerA(1, "instant");
  }, [allerA]);

  /** Règle du bandeau : cliquer ou glisser (souris, doigt) pour se déplacer dans le temps. */
  const surRail = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const rail = e.currentTarget;
      const rect = rail.getBoundingClientRect();
      const vers = (x: number) => allerA(clamp((x - rect.left) / rect.width, 0, 1), "instant");
      try {
        rail.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      vers(e.clientX);
      const bouge = (ev: PointerEvent) => vers(ev.clientX);
      const fin = () => {
        rail.removeEventListener("pointermove", bouge);
        rail.removeEventListener("pointerup", fin);
        rail.removeEventListener("pointercancel", fin);
      };
      rail.addEventListener("pointermove", bouge);
      rail.addEventListener("pointerup", fin);
      rail.addEventListener("pointercancel", fin);
    },
    [allerA],
  );

  return {
    frise,
    pret,
    refs: { racine, scene, piste, tete, murFroid, arcade },
    hud: {
      racine: hudRacine,
      annee: hudAnnee,
      periode: hudPeriode,
      rail: hudRail,
      prec: btnPrec,
      suiv: btnSuiv,
      titrePrec,
      titreSuiv,
    },
    aller,
    surFocus,
    surFocusFin,
    surRail,
  };
}
