"use client";

/**
 * Aide de première visite d'une scène 3D (grammaire d'interaction « Saydnaya »).
 *
 * À placer dans le PARENT POSITIONNÉ de la scène (position: relative) : la carte est en `absolute`,
 * centrée, z-index 30. La scène reste manipulable sous l'aide (le fond ne bloque rien).
 *
 *   <div style={{ position: "relative" }}>
 *     <SceneCanvas … />
 *     <HelpHint id="plan" onClose={() => setCoque(0.4)} />
 *   </div>
 *
 * Fermée (bouton ×, Échap, ou premier appui sur la scène), elle ne revient plus :
 * mémorisation dans localStorage (`memoires2046:aide:<id>`), repli sur la mémoire de session.
 * Rien n'est rendu côté serveur, en mode léger ni sans WebGL (pas de caméra à déplacer).
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useQuality } from "@/lib/quality";
import { Icon } from "./Icon";
import styles from "./HelpHint.module.css";

const PREFIX = "memoires2046:aide:";
const FONDU_MS = 200;

/** Repli quand localStorage est indisponible (navigation privée) : on retient au moins pour la session. */
const fermees = new Set<string>();
const abonnes = new Set<() => void>();

function estFermee(id: string): boolean {
  if (fermees.has(id)) return true;
  try {
    return window.localStorage.getItem(PREFIX + id) !== null;
  } catch {
    return false;
  }
}

function memoriser(id: string) {
  fermees.add(id);
  try {
    window.localStorage.setItem(PREFIX + id, "1");
  } catch {
    /* quota / navigation privée : mémoire de session seulement */
  }
}

/**
 * Remet l'aide `id` à zéro (toutes les aides si `id` est omis). Pour les tests :
 * les aides déjà montées se ré-affichent d'elles-mêmes après leur délai.
 */
export function resetHelp(id?: string) {
  if (id === undefined) fermees.clear();
  else fermees.delete(id);
  try {
    if (id !== undefined) {
      window.localStorage.removeItem(PREFIX + id);
    } else {
      const cles: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(PREFIX)) cles.push(k);
      }
      cles.forEach((k) => window.localStorage.removeItem(k));
    }
  } catch {
    /* rien à effacer */
  }
  abonnes.forEach((f) => f());
}

type Phase = "cachee" | "ouverte" | "fermeture";

export function HelpHint({ id, onClose, delayMs = 500 }: { id: string; onClose?: () => void; delayMs?: number }) {
  const { ready, mode, webgl, reducedMotion } = useQuality();
  const actif = ready && mode === "3d" && webgl;

  const [phase, setPhase] = useState<Phase>("cachee");
  const [tactile, setTactile] = useState(false);
  const [relance, setRelance] = useState(0);

  const titreId = useId();
  const texteId = useId();
  const coucheRef = useRef<HTMLDivElement>(null);
  const carteRef = useRef<HTMLDivElement>(null);
  const fermerRef = useRef<HTMLButtonElement>(null);
  const precedentRef = useRef<HTMLElement | null>(null);
  const fermeRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // resetHelp() : on ré-évalue l'affichage
  useEffect(() => {
    const f = () => setRelance((n) => n + 1);
    abonnes.add(f);
    return () => {
      abonnes.delete(f);
    };
  }, []);

  // Ouverture après le délai, si l'aide n'a jamais été fermée
  useEffect(() => {
    if (!actif || phase !== "cachee" || estFermee(id)) return;
    const t = window.setTimeout(() => {
      if (estFermee(id)) return;
      fermeRef.current = false;
      setTactile(window.matchMedia("(pointer: coarse)").matches);
      setPhase("ouverte");
    }, delayMs);
    return () => window.clearTimeout(t);
  }, [actif, id, delayMs, phase, relance]);

  const ouverte = actif && phase === "ouverte";

  // Focus : sur le bouton fermer à l'ouverture (on retient l'élément précédent)
  useEffect(() => {
    if (!ouverte) return;
    const courant = document.activeElement;
    precedentRef.current =
      courant instanceof HTMLElement && courant !== document.body && !carteRef.current?.contains(courant) ? courant : null;
    fermerRef.current?.focus({ preventScroll: true });
  }, [ouverte]);

  const fermer = useCallback(
    (rendreLeFocus: boolean) => {
      if (fermeRef.current) return;
      fermeRef.current = true;
      memoriser(id);
      const precedent = precedentRef.current;
      precedentRef.current = null;
      if (rendreLeFocus && precedent?.isConnected) precedent.focus({ preventScroll: true });
      setPhase(reducedMotion ? "cachee" : "fermeture");
      onCloseRef.current?.();
    },
    [id, reducedMotion],
  );

  // Fin du fondu de sortie
  useEffect(() => {
    if (phase !== "fermeture") return;
    const t = window.setTimeout(() => setPhase("cachee"), FONDU_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Échap, et premier appui sur la scène (fond) : la scène reçoit aussi l'appui, rien n'est bloqué
  useEffect(() => {
    if (!ouverte) return;
    const parent = coucheRef.current?.parentElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer(true);
    };
    const onDown = (e: PointerEvent) => {
      if (!carteRef.current?.contains(e.target as Node)) fermer(false);
    };
    document.addEventListener("keydown", onKey);
    parent?.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      parent?.removeEventListener("pointerdown", onDown, true);
    };
  }, [ouverte, fermer]);

  if (!actif || phase === "cachee") return null;

  return (
    <div ref={coucheRef} className={styles.layer} data-help-layer="">
      <div
        ref={carteRef}
        className={styles.card}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titreId}
        aria-describedby={texteId}
        data-help={id}
        data-state={phase === "fermeture" ? "closing" : "open"}
        data-motion={reducedMotion ? "none" : "fade"}
      >
        <p id={titreId} className="sr-only">
          Comment se déplacer
        </p>
        <div id={texteId} className={styles.text}>
          <p className={styles.lead}>
            {tactile ? "Faites glisser pour tourner, pincez pour zoomer." : "Cliquez et faites glisser pour déplacer la caméra."}
          </p>
          <p className={styles.sub}>Meilleure expérience avec des écouteurs.</p>
        </div>
        <button ref={fermerRef} type="button" className={styles.close} aria-label="Fermer l'aide" onClick={() => fermer(true)}>
          <Icon name="close" size={20} />
        </button>
      </div>
    </div>
  );
}
