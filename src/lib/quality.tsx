"use client";

/**
 * Qualité d'affichage : 3D / mode léger, WebGL, réduction des animations, palier de performance.
 *  - mode "3d"    : scènes Three.js si WebGL est disponible
 *  - mode "light" : version légère sans 3D, en dessins (mêmes informations, mêmes actions)
 * Forçage pour les tests : ?mode=light  ou  ?mode=3d  (mémorisé).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Mode = "3d" | "light";
export type Tier = "high" | "low";

interface QualityValue {
  /** false tant que la détection client n'est pas faite (rendu serveur / hydratation). */
  ready: boolean;
  mode: Mode;
  setMode: (m: Mode) => void;
  webgl: boolean;
  reducedMotion: boolean;
  tier: Tier;
  /** Vrai quand on peut monter une scène 3D. */
  use3D: boolean;
}

const MODE_KEY = "memoires2046:mode";

const Ctx = createContext<QualityValue>({
  ready: false,
  mode: "3d",
  setMode: () => {},
  webgl: false,
  reducedMotion: false,
  tier: "high",
  use3D: false,
});

function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function QualityProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [mode, setModeState] = useState<Mode>("3d");
  const [webgl, setWebgl] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tier, setTier] = useState<Tier>("high");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => setReducedMotion(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const weak =
      coarse ||
      (nav.hardwareConcurrency ?? 8) <= 4 ||
      (nav.deviceMemory ?? 8) <= 4 ||
      !!nav.connection?.saveData ||
      window.innerWidth < 700;
    setTier(weak ? "low" : "high");

    setWebgl(detectWebGL());

    const q = new URLSearchParams(window.location.search).get("mode");
    let m: Mode = "3d";
    try {
      if (q === "light" || q === "3d") window.localStorage.setItem(MODE_KEY, q);
      const stored = window.localStorage.getItem(MODE_KEY);
      if (stored === "light" || stored === "3d") m = stored;
    } catch {
      if (q === "light" || q === "3d") m = q;
    }
    setModeState(m);
    setReady(true);
    return () => mq.removeEventListener("change", onMq);
  }, []);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    try {
      window.localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<QualityValue>(
    () => ({ ready, mode, setMode, webgl, reducedMotion, tier, use3D: ready && webgl && mode === "3d" }),
    [ready, mode, setMode, webgl, reducedMotion, tier],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useQuality = () => useContext(Ctx);
