"use client";

/**
 * Écran « Plan » = état « Explorer » de l'expérience (cf. docs/EXPERIENCE-SAYDNAYA.md) :
 * colonne gauche (répertoire par salle / par époque), maquette 3D au trait à droite (auto-rotation lente, curseur de
 * transparence, étiquettes ancrées, survol à la teinte de la salle), clic = vol de caméra puis route de la salle.
 * Sans 3D (mode léger, WebGL absent) : plan d'architecte SVG dont les ailes sont de vrais liens.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { HelpHint } from "@/components/ui/HelpHint";
import { Icon } from "@/components/ui/Icon";
import { OpacitySlider } from "@/components/ui/OpacitySlider";
import SceneCanvas from "@/components/three/SceneCanvas";
import { LabelsLayer } from "@/components/three/ModelLabel";
import { POSES, type CameraPose, type LieuSlug } from "@/components/three/museumLayout";
import { SALLES, getSalle, piecesDeSalle, type SalleSlug } from "@/data/collection";
import { useQuality } from "@/lib/quality";
import { ExplorePanel, type EnterTarget } from "./ExplorePanel";
import { PlanGuide } from "./PlanGuide";
import { PLAN_DESCRIPTION, PlanPoster } from "./PlanPoster";
import { PlanScene, type PlanSceneHandle } from "./PlanScene";
import styles from "./PlanExperience.module.css";

/** Destination et pose d'arrivée de chaque lieu cliquable : une route par salle, la chronologie (hall) et la visite guidée (entrée). */
const DEST: Record<EnterTarget, { href: string; pose: CameraPose; nom: string }> = {
  ...(Object.fromEntries(
    SALLES.map((s) => [s.slug, { href: `/salle/${s.slug}`, pose: POSES[s.slug], nom: `la ${s.titre.charAt(0).toLowerCase()}${s.titre.slice(1)}` }]),
  ) as Record<SalleSlug, { href: string; pose: CameraPose; nom: string }>),
  hall: { href: "/chronologie", pose: POSES.hall, nom: "la chronologie, le cadran 2006 → 2046" },
  entree: { href: "/visite", pose: POSES.entree, nom: "l’entrée du musée, début de la visite guidée" },
};

const COQUE_INITIALE = 0.4;
const COQUE_ACCUEIL = 0.62; // coque plus pleine tant que l'aide est ouverte ; passe à ~40 % à sa fermeture
const AIDE_KEY = "memoires2046:aide:plan";

const modifie = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

export function PlanExperience() {
  const router = useRouter();
  const { use3D, reducedMotion } = useQuality();
  const descId = useId();
  const scene = useRef<PlanSceneHandle>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<LieuSlug | null>(null);
  const [selected, setSelected] = useState<SalleSlug | null>(null);
  const [busy, setBusy] = useState<EnterTarget | null>(null);
  const busyRef = useRef(false);
  const [shell, setShell] = useState(COQUE_INITIALE);
  const shellRef = useRef(COQUE_INITIALE);
  const touched = useRef(false);
  const raf = useRef(0);

  // Première visite : l'aide est ouverte, la coque est plus pleine ; à sa fermeture elle s'allège à ~40 %.
  useEffect(() => {
    let vue = false;
    try {
      vue = window.localStorage.getItem(AIDE_KEY) !== null;
    } catch {
      /* rien */
    }
    if (!vue && !touched.current) {
      shellRef.current = COQUE_ACCUEIL;
      setShell(COQUE_ACCUEIL);
    }
    return () => cancelAnimationFrame(raf.current);
  }, []);

  const changeShell = useCallback((v: number) => {
    touched.current = true;
    cancelAnimationFrame(raf.current);
    shellRef.current = v;
    setShell(v);
  }, []);

  const fermerAide = useCallback(() => {
    if (touched.current) return;
    const from = shellRef.current;
    if (reducedMotion || from === COQUE_INITIALE) {
      shellRef.current = COQUE_INITIALE;
      setShell(COQUE_INITIALE);
      return;
    }
    const t0 = performance.now();
    const pas = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      const v = from + (COQUE_INITIALE - from) * e;
      shellRef.current = v;
      setShell(v);
      if (k < 1 && !touched.current) raf.current = requestAnimationFrame(pas);
    };
    raf.current = requestAnimationFrame(pas);
  }, [reducedMotion]);

  /** Vol de caméra vers le lieu, puis changement de route à l'arrivée (tout de suite sans 3D ou sans animation). */
  const entrer = useCallback(
    async (cible: EnterTarget) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(cible);
      const { href, pose } = DEST[cible];
      try {
        await scene.current?.fly(pose);
      } finally {
        router.push(href);
      }
    },
    [router],
  );

  const surLien = useCallback(
    (cible: EnterTarget, e: MouseEvent<HTMLElement>) => {
      if (modifie(e) || !use3D || !scene.current) return; // le lien fait son travail (nouvel onglet, pas de 3D…)
      e.preventDefault();
      void entrer(cible);
    },
    [entrer, use3D],
  );

  const choisirSalle = useCallback((s: SalleSlug | null) => setSelected(s), []);
  const survoler = useCallback((s: LieuSlug | null) => setHover(s), []);
  const depuisScene = useCallback((s: LieuSlug) => void entrer(s), [entrer]);

  const actif: LieuSlug | null = busy ?? selected;
  const annonce = busy
    ? `Vol de la caméra vers ${DEST[busy].nom}.`
    : selected
      ? `${getSalle(selected)?.titre} sélectionnée : ${piecesDeSalle(selected).length} pièces. Activez « Entrer dans la salle » pour la visiter.`
      : "";

  return (
    <div className={styles.page}>
      <div className={styles.stage} data-busy={busy ? "" : undefined} data-mode={use3D ? "3d" : "light"}>
        <ExplorePanel hover={hover} onHover={survoler} selected={selected} onSelect={choisirSalle} onEnter={surLien} />

        <div className={styles.scene} role="region" aria-label="Maquette du musée" aria-describedby={descId}>
          <SceneCanvas
            className={styles.canvas}
            camera={{ fov: POSES.ensemble.fov, near: 0.1, far: 320, position: POSES.ensemble.position }}
            poster={<PlanPoster hover={hover} selected={selected} onHover={survoler} />}
          >
            <PlanScene
              ref={scene}
              labels={labels}
              hover={hover}
              active={actif}
              shell={shell}
              interactive={!busy}
              autoRotate={!reducedMotion}
              onHover={survoler}
              onSelect={depuisScene}
            />
          </SceneCanvas>
          <LabelsLayer ref={labels} />

          {use3D && (
            <>
              <div className={styles.slider}>
                <span className={styles.sliderLabel} aria-hidden="true">
                  Transparence des murs
                </span>
                <OpacitySlider value={shell} onChange={changeShell} />
              </div>
              <div className={styles.tools}>
                <button type="button" className={`btn btn--ghost btn--sm ${styles.reset}`} onClick={() => void scene.current?.reset()}>
                  <Icon name="rotate" size={16} />
                  <span className={styles.resetText}>Réinitialiser la vue</span>
                </button>
              </div>
              <HelpHint id="plan" onClose={fermerAide} />
            </>
          )}
          <p className={styles.caption}>Maquette imaginée · les récits de 2028 à 2046 sont des scénarios imaginés.</p>
        </div>
      </div>

      <PlanGuide />

      <p id={descId} className="sr-only">
        {PLAN_DESCRIPTION}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {annonce}
      </p>
    </div>
  );
}

