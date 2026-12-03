"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import { CHARNIERE, DEBUT, DUREE, LIBELLES_REPERES, fraction } from "./donnees";

/**
 * Frise épinglée : ordinateur, fenêtre assez haute ET sans réduction des animations.
 * Sinon (téléphone, sans JS, réduction des animations) : liste chronologique verticale, rendue côté serveur.
 */
export const QUERY_FRISE = "(min-width: 961px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";

/** Pixels de défilement vertical pour un pixel de panoramique horizontal (< 1 : la frise avance un peu plus vite). */
const RATIO = 0.82;
/** Tolérance (en années) pour décider qu'on est « sur » un repère. */
const EPS = 0.2;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const LIBELLE_PERIODE = {
  documente: "Histoire documentée",
  charniere: `${CHARNIERE} · aujourd’hui`,
  imagine: "Futurs imaginés",
} as const;

/**
 * Orchestre la frise horizontale : détection du mode, épinglage GSAP (ScrollTrigger, `gsap.matchMedia`),
 * parallaxe, bandeau d'année, entrée « courante », navigation Précédent/Suivant, glisser sur la règle,
 * et accessibilité (un focus clavier hors de la fenêtre fait défiler la page jusqu'à l'entrée).
 */
export function useFrise(annees: number[]) {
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
  const arrets = useRef<number[]>([]);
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

  /* 2 ─ Repères d'arrêt (entrées visibles + charnière) pour Précédent / Suivant. */
  const cle = annees.join(",");
  useEffect(() => {
    arrets.current = [...annees, CHARNIERE].sort((a, b) => a - b);
    majHud.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  /** Fait défiler la page jusqu'à la progression `p` (0..1) de la frise épinglée. */
  const allerA = useCallback((p: number, comportement: ScrollBehavior) => {
    const st = declencheur.current;
    if (!st) return;
    window.scrollTo({ top: st.start + clamp(p, 0, 1) * (st.end - st.start), behavior: comportement });
  }, []);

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

        const entrees = Array.from(pisteEl.querySelectorAll<HTMLElement>("[data-entree]")).map((el) => ({
          el,
          annee: Number(el.dataset.annee),
        }));
        let derniereAnnee = -1;
        let dernierePeriode = "";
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
        // Lumière : sable → indigo en franchissant 2026 (milieu exact de la frise).
        if (murFroid.current) {
          tl.fromTo(murFroid.current, { opacity: 0 }, { opacity: 1, duration: 0.26, ease: "power1.inOut" }, 0.37);
        }

        /** Précédent / Suivant : actifs seulement s'il reste un repère de ce côté, et titrés (« 2013 · Centrale… »). */
        const voisins = { prec: "\u0000", suiv: "\u0000" };
        const ecrireVoisin = (
          cle: "prec" | "suiv",
          annee: number | undefined,
          bouton: HTMLButtonElement | null,
          titre: HTMLSpanElement | null,
        ) => {
          const libelle = annee === undefined ? "" : (LIBELLES_REPERES[annee] ?? String(annee));
          if (libelle === voisins[cle]) return;
          voisins[cle] = libelle;
          bouton?.setAttribute("aria-disabled", String(annee === undefined));
          bouton?.setAttribute(
            "aria-label",
            libelle ? `Repère ${cle === "prec" ? "précédent" : "suivant"} : ${libelle}` : `Repère ${cle === "prec" ? "précédent" : "suivant"}`,
          );
          if (titre) titre.textContent = libelle;
        };
        const boutons = () => {
          const st = declencheur.current;
          const a = DEBUT + (st ? st.progress : tl.progress()) * DUREE;
          const liste = arrets.current;
          let avant: number | undefined;
          for (const x of liste) if (x < a - EPS) avant = x;
          const apres = liste.find((x) => x > a + EPS);
          ecrireVoisin("prec", avant, btnPrec.current, titrePrec.current);
          ecrireVoisin("suiv", apres, btnSuiv.current, titreSuiv.current);
        };

        const maj = () => {
          const p = tl.progress();
          const annee = DEBUT + p * DUREE;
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

          // Entrée « courante » : la plus proche du repère central, à moins de ~1,6 an.
          let meilleur: HTMLElement | null = null;
          let ecart = 1.6;
          for (const e of entrees) {
            if (e.el.dataset.visible !== "true") continue;
            const d = Math.abs(e.annee - annee);
            if (d < ecart) {
              ecart = d;
              meilleur = e.el;
            }
          }
          if (meilleur !== courant) {
            courant?.removeAttribute("data-courant");
            meilleur?.setAttribute("data-courant", "true");
            courant = meilleur;
          }
          boutons();
        };

        tl.eventCallback("onUpdate", maj);
        declencheur.current = tl.scrollTrigger ?? null;
        majHud.current = maj;
        maj();

        // Les polices peuvent décaler la mise en page : on recalcule une fois qu'elles sont prêtes.
        document.fonts?.ready.then(() => {
          if (!annule) ScrollTrigger.refresh();
        });

        marquerVus(true);
        setPret(true);

        return () => {
          courant?.removeAttribute("data-courant");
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
      const annee = DEBUT + st.progress * DUREE;
      const liste = arrets.current;
      const cible =
        sens > 0 ? liste.find((a) => a > annee + EPS) : [...liste].reverse().find((a) => a < annee - EPS);
      if (cible !== undefined) allerA(fraction(cible), "smooth");
    },
    [allerA],
  );

  /** Focus clavier sur une entrée hors de la fenêtre visible : on amène la frise jusqu'à elle (jamais inatteignable). */
  const surFocus = useCallback(
    (el: HTMLElement, annee: number) => {
      const sceneEl = scene.current;
      if (!declencheur.current || !sceneEl) return;
      const etiquette = el.querySelector<HTMLElement>("[data-carte]") ?? el;
      const r = etiquette.getBoundingClientRect();
      const c = sceneEl.getBoundingClientRect();
      const marge = 56;
      if (r.left >= c.left + marge && r.right <= c.right - marge) return;
      allerA(fraction(annee), "instant");
    },
    [allerA],
  );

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
    surRail,
  };
}
