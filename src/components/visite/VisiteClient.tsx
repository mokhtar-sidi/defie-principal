"use client";

/**
 * Écran 7 — « Sur les traces de la clé » : un témoignage guidé en quatre étapes, la maquette du musée volant en fond.
 *  - l'étape est dans l'URL (`?etape=1..4`), changée sans rechargement ; le bouton Précédent du navigateur revient à l'étape d'avant ;
 *  - au changement d'étape, le focus passe au titre de la nouvelle étape (annonce aux lecteurs d'écran) et la voix s'arrête ;
 *  - ← / → changent d'étape quand le focus n'est pas dans un champ ;
 *  - la narration vocale ne démarre que sur clic ; l'ambiance sonore baisse pendant qu'elle parle (duck).
 */
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { OpacitySlider } from "@/components/ui/OpacitySlider";
import { StatusChip } from "@/components/ui/StatusChip";
import { NB_ETAPES, etapeDepuisParam, getEtape, type NumeroEtape } from "@/data/visite";
import { IMAGES } from "@/data/story";
import { duck } from "@/lib/ambient";
import { useQuality } from "@/lib/quality";
import { Bar } from "./Bar";
import { Panel } from "./Panel";
import { PlanFallback } from "./PlanFallback";
import { Stepper } from "./Stepper";
import { VisiteBackdrop } from "./VisiteBackdrop";
import { useNarration } from "./useNarration";
import styles from "./VisiteClient.module.css";

/** Les touches fléchées appartiennent à ces éléments quand le focus s'y trouve. */
const ZONES_A_FLECHES = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="tablist"], [role="radiogroup"], [role="listbox"], [role="menu"], [role="spinbutton"]';

export default function VisiteClient() {
  const params = useSearchParams();
  const param = params.get("etape");
  const etape: NumeroEtape = etapeDepuisParam(param);
  const data = getEtape(etape);
  const { use3D, reducedMotion } = useQuality();

  const [recitOuvert, setRecitOuvert] = useState(true);
  const [pret3D, setPret3D] = useState(false);
  const [coque, setCoque] = useState(0.4);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const libreRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const etapeRef = useRef(etape);
  useEffect(() => {
    etapeRef.current = etape;
  });

  // Sans 3D (mode léger), on repart de zéro à la prochaine activation : le plan reste visible jusqu'à la première image.
  useEffect(() => {
    if (!use3D) setPret3D(false);
  }, [use3D]);

  // Téléphone : la barre du bas est collante. Les éléments que le clavier ou `scrollIntoView` amène à l'écran ne doivent pas passer dessous.
  useEffect(() => {
    const html = document.documentElement;
    const barre = barRef.current;
    if (!barre) return;
    const mq = window.matchMedia("(max-width: 1099px)");
    const maj = () => {
      html.style.scrollPaddingBottom = mq.matches ? `${Math.ceil(barre.getBoundingClientRect().height) + 16}px` : "";
    };
    maj();
    const ro = new ResizeObserver(maj);
    ro.observe(barre);
    mq.addEventListener("change", maj);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", maj);
      html.style.scrollPaddingBottom = "";
    };
  }, []);

  // Le titre de l'onglet et de l'historique suit l'étape (un lecteur d'écran l'annonce au changement de page).
  useEffect(() => {
    document.title = `Étape ${etape} sur ${NB_ETAPES}\u00a0: ${data.nom} — Visite guidée · Mémoires de 2046`;
  }, [etape, data.nom]);

  // Une adresse invalide (?etape=9, ?etape=abc) est ramenée à l'étape affichée, sans ajouter d'entrée à l'historique.
  useEffect(() => {
    if (param !== null && param !== String(etape)) {
      const url = new URL(window.location.href);
      url.searchParams.set("etape", String(etape));
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, [param, etape]);

  /** Change d'étape sans recharger la page : une nouvelle entrée d'historique (le bouton Précédent du navigateur revient). */
  const aller = useCallback((n: number) => {
    const cible = Math.min(NB_ETAPES, Math.max(1, Math.round(n)));
    if (cible === etapeRef.current) return;
    const url = new URL(window.location.href);
    url.searchParams.set("etape", String(cible));
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  // Nouvelle étape : le focus passe au titre (annoncé), la page remonte pour voir la maquette voler.
  const vue = useRef<NumeroEtape | null>(null);
  useEffect(() => {
    if (vue.current !== null && vue.current !== etape) {
      titreRef.current?.focus({ preventScroll: true });
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
    vue.current = etape;
  }, [etape, reducedMotion]);

  // ← / → : étape précédente / suivante, sauf si le focus est dans un champ ou un composant qui utilise les flèches.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const cible = e.target instanceof Element ? e.target : null;
      if (cible?.closest(ZONES_A_FLECHES)) return;
      e.preventDefault();
      aller(etapeRef.current + (e.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [aller]);

  // L'image de l'étape suivante est prête avant qu'on y arrive.
  useEffect(() => {
    if (etape === 1) {
      const img = new Image();
      img.src = IMAGES.cle.src;
    }
  }, [etape]);

  const narration = useNarration(data.recit, etape, { onSpeakingChange: duck });
  const phraseActive = narration.status === "idle" ? -1 : narration.index;
  const masquerPlan = etape === 4 || (use3D && pret3D);

  return (
    <div className={styles.root} data-etape={etape}>
      <div className={styles.haut}>
        <VisiteBackdrop etape={etape} libreRef={libreRef} coque={coque} onReady3D={() => setPret3D(true)} onGo={aller} />
        <div className={styles.rail}>
          <Stepper etape={etape} onGo={aller} />
        </div>
        <div className={styles.free} ref={libreRef}>
          <div className={styles.plan} data-masque={masquerPlan}>
            <PlanFallback etape={etape} onGo={aller} />
          </div>
          {use3D && etape !== 4 && <OpacitySlider value={coque} onChange={setCoque} className={styles.curseur} />}
          <div className={styles.legende} data-visible={etape === 4} aria-hidden={etape === 4 ? undefined : true}>
            <StatusChip statut="imagine" />
            <p>{getEtape(4).legende}</p>
          </div>
        </div>
      </div>

      <Panel
        className={styles.panneau}
        etape={etape}
        data={data}
        recitOuvert={recitOuvert}
        onToggleRecit={() => setRecitOuvert((o) => !o)}
        phraseActive={phraseActive}
        titreRef={titreRef}
      />
      <Bar rootRef={barRef} className={styles.barre} etape={etape} narration={narration} recitOuvert={recitOuvert} onToggleRecit={() => setRecitOuvert((o) => !o)} onGo={aller} />
    </div>
  );
}
