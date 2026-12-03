"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useQuality } from "@/lib/quality";
import { useSectionProgress } from "@/lib/scroll";
import { CHAPITRES, ID_ESSENTIEL } from "./content";
import { EntreeTexte, PieceTexte, PortraitTexte, SallesTexte, VoyageTexte } from "./Chapters";
import { FramedPhoto } from "./FramedPhoto";
import { HomePoster } from "./HomePoster";
import { ProgressRail } from "./ProgressRail";
import { DEFAULT_LAYOUT, MOBILE_MAX, frameCssVars, type ArtSlot, type SceneLayout } from "./layout";
import { P_FLASH, STOPS, chapterWeight, flashAmount, nearestStop, smoothstep, type HomeDriver } from "./timeline";
import styles from "./HomeScrolly.module.css";

/** La 3D (three, R3F, drei) est chargée à part : l'affiche et le texte s'affichent sans l'attendre. */
const HomeStage = dynamic(() => import("./scene/HomeStage"), { ssr: false, loading: () => <HomePoster /> });

const SMOOTH = 4.2; // λ de l'amortissement de la progression (s⁻¹)

const SECTIONS = [
  { Texte: EntreeTexte, cls: "on-paper" },
  { Texte: PortraitTexte, cls: "" },
  { Texte: VoyageTexte, cls: "" },
  { Texte: PieceTexte, cls: "" },
  { Texte: SallesTexte, cls: "" },
] as const;

export default function HomeScrolly({ onFail }: { onFail: () => void }) {
  const { reducedMotion, tier, use3D, ready } = useQuality();
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const progress = useSectionProgress(trackRef);
  const driver = useRef<HomeDriver>({ pd: 0 });
  const layout = useRef<SceneLayout>({ ...DEFAULT_LAYOUT });
  const [active, setActive] = useState(0);
  const cssVars = useMemo(() => frameCssVars() as CSSProperties, []);

  /* ── Mesure des fentes d'art (DOM → scène) ── */
  useEffect(() => {
    const stage = stageRef.current;
    const model = modelRef.current;
    const full = fullRef.current;
    if (!stage || !model || !full) return;
    const slot = (r: DOMRect, s: DOMRect): ArtSlot => ({
      cx: (r.left + r.width / 2 - s.left) / s.width,
      cy: (r.top + r.height / 2 - s.top) / s.height,
      w: r.width / s.width,
      h: r.height / s.height,
    });
    const measure = () => {
      const s = stage.getBoundingClientRect();
      if (!s.width || !s.height) return;
      const L = layout.current;
      L.mobile = s.width <= MOBILE_MAX;
      L.model = slot(model.getBoundingClientRect(), s);
      L.full = slot(full.getBoundingClientRect(), s);
      L.version++;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(model);
    ro.observe(full);
    return () => ro.disconnect();
  }, []);

  /* ── Pilote du défilement : progression amortie → texte, voiles, fondu de lumière (et caméra via `driver`) ── */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const groups: HTMLElement[][] = CHAPITRES.map(() => []);
    stage.querySelectorAll<HTMLElement>("[data-chapter]").forEach((el) => groups[Number(el.dataset.chapter)]?.push(el));

    let pd = progress.current;
    let raf = 0;
    let last = 0;
    let shown = -1;

    const target = () => (reducedMotion ? STOPS[nearestStop(progress.current)] : progress.current);

    const apply = () => {
      driver.current.pd = pd;
      const act = nearestStop(pd);
      groups.forEach((els, i) => {
        const w = reducedMotion ? (i === act ? 1 : 0) : chapterWeight(i, pd);
        const dir = pd > STOPS[i] ? "-1" : "1";
        els.forEach((el) => {
          el.style.setProperty("--w", w.toFixed(3));
          el.style.setProperty("--dir", dir);
          el.dataset.active = w > 0.5 ? "true" : "false";
        });
      });
      stage.style.setProperty("--p", pd.toFixed(4));
      stage.style.setProperty("--inside", (reducedMotion ? (pd >= P_FLASH ? 1 : 0) : smoothstep(P_FLASH, P_FLASH + 0.05, pd)).toFixed(3));
      stage.style.setProperty("--flash", (reducedMotion ? 0 : flashAmount(pd)).toFixed(3));
      if (act !== shown) {
        shown = act;
        setActive(act);
      }
    };

    const tick = (t: number) => {
      raf = 0;
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const tg = target();
      if (reducedMotion) pd = tg;
      else pd += (tg - pd) * (1 - Math.exp(-SMOOTH * dt));
      const settled = Math.abs(tg - pd) < 0.0003;
      if (settled) pd = tg;
      apply();
      if (!settled) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    pd = target();
    apply();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [progress, reducedMotion]);

  /* ── Scène en échec (erreur WebGL, contexte perdu) : retour au défilement classique ── */
  useEffect(() => {
    if (!ready || !use3D) return;
    const el = sceneRef.current;
    if (!el) return;
    let timer = 0;
    const check = () => {
      if (el.querySelector("[data-scene]") && !el.querySelector("[data-ready]")) onFail();
    };
    const mo = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(check, 500);
    });
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      window.clearTimeout(timer);
    };
  }, [ready, use3D, onFail]);

  /* ── Aller à un chapitre ── */
  const goTo = useCallback(
    (i: number, instant = false) => {
      const track = trackRef.current;
      if (!track) return;
      const top = window.scrollY + track.getBoundingClientRect().top;
      const total = track.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + STOPS[i] * total, behavior: instant || reducedMotion ? "instant" : "smooth" });
    },
    [reducedMotion],
  );

  const onSkip = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    goTo(CHAPITRES.length - 1, true);
    window.requestAnimationFrame(() => document.getElementById(CHAPITRES[CHAPITRES.length - 1].titreId)?.focus({ preventScroll: true }));
  };

  return (
    <div className={styles.root} style={cssVars}>
      <a className={styles.skip} href={`#${CHAPITRES.find((c) => c.id === ID_ESSENTIEL)?.titreId}`} onClick={onSkip}>
        Passer à l’essentiel
      </a>
      <div ref={trackRef} className={styles.track}>
        <div ref={stageRef} className={styles.stage}>
          <div ref={sceneRef} className={styles.sceneLayer}>
            <HomeStage driver={driver} layout={layout} reducedMotion={reducedMotion} tier={tier} />
          </div>
          <div className={styles.scrimInside} aria-hidden="true" />

          <div className={styles.layout}>
            <div ref={modelRef} className={styles.cellModel} aria-hidden="true" />
            <div ref={fullRef} className={styles.cellFull} aria-hidden="true" />

            <div className={styles.cellText}>
              {SECTIONS.map(({ Texte, cls }, i) => (
                <section
                  key={CHAPITRES[i].id}
                  id={i === CHAPITRES.length - 1 ? ID_ESSENTIEL : undefined}
                  data-chapter={i}
                  data-active={i === 0 ? "true" : "false"}
                  className={[styles.chapter, cls].filter(Boolean).join(" ")}
                  aria-labelledby={CHAPITRES[i].titreId}
                  onFocusCapture={() => {
                    if (nearestStop(driver.current.pd) !== i) goTo(i, true);
                  }}
                >
                  <Texte />
                </section>
              ))}
            </div>

            <figure className={`${styles.cellPortrait} ${styles.reveal}`} data-chapter="0" data-active="true">
              <FramedPhoto className={styles.portraitFrame} priority />
              <figcaption className={styles.portraitTag}>Nouakchott, 2046 · Récit imaginé</figcaption>
            </figure>
          </div>

          <div className={styles.flash} aria-hidden="true" />
          <div className={styles.band} aria-hidden="true" />
          <ProgressRail active={active} onGo={(i) => goTo(i)} />
          <div className={styles.hint} aria-hidden="true">
            <span>Faire défiler</span>
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
