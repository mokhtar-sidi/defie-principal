"use client";

/**
 * Enveloppe robuste autour du <Canvas> de React Three Fiber.
 *  - affiche `poster` (image légère, mêmes informations) tant que la 3D n'est pas prête,
 *    ou définitivement si : mode léger, WebGL absent, contexte perdu, erreur de scène ;
 *  - monte le Canvas uniquement côté client (pas de souci SSR) ;
 *  - met le rendu en pause quand le canvas est hors écran ou l'onglet caché ;
 *  - limite le DPR selon le palier de performance (useQuality().tier).
 *
 * Les contrôles interactifs (liste, boutons, liens) restent dans le DOM, HORS de ce composant :
 * le canvas est décoratif pour les lecteurs d'écran (aria-hidden) sauf si `label` est fourni.
 */
import { Canvas, type CanvasProps } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import { useQuality } from "@/lib/quality";
import styles from "./SceneCanvas.module.css";

interface SceneCanvasProps extends Omit<CanvasProps, "children"> {
  /** Contenu 3D (enfants du Canvas). */
  children: ReactNode;
  /** Image légère affichée sans 3D (et pendant le chargement). */
  poster: ReactNode;
  className?: string;
  /** Description alternative du rendu 3D (role="img"). Sans label : aria-hidden. */
  label?: string;
  /** Pause du rendu hors écran (défaut : oui). */
  pauseWhenHidden?: boolean;
  /** Appelé quand la première image 3D est affichée. */
  onReady?: () => void;
}

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[SceneCanvas] erreur de scène 3D, retour à l'image légère :", error, info.componentStack);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function SceneCanvas({
  children,
  poster,
  className,
  label,
  pauseWhenHidden = true,
  onReady,
  frameloop,
  dpr,
  gl,
  onCreated,
  ...canvasProps
}: SceneCanvasProps) {
  const { use3D, tier } = useQuality();
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !pauseWhenHidden) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [pauseWhenHidden]);

  // Si la 3D est coupée (mode léger), on repart de zéro à la prochaine activation.
  useEffect(() => {
    if (!use3D) {
      setCanvasReady(false);
      setBroken(false);
    }
  }, [use3D]);

  const show3D = use3D && !broken;
  const running = visible && tabVisible;

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} data-scene={show3D && canvasReady ? "3d" : "poster"}>
      <div
        className={styles.poster}
        data-hidden={show3D && canvasReady}
        aria-hidden={show3D && canvasReady ? true : undefined}
        inert={show3D && canvasReady ? true : undefined}
      >
        {poster}
      </div>

      {show3D && (
        <div
          className={styles.canvas}
          data-ready={canvasReady}
          role={label ? "img" : undefined}
          aria-label={label}
          aria-hidden={label ? undefined : true}
        >
          <SceneBoundary onError={() => setBroken(true)}>
            <Canvas
              {...canvasProps}
              dpr={dpr ?? [1, tier === "low" ? 1.5 : 2]}
              frameloop={running ? (frameloop ?? "always") : "never"}
              gl={{ antialias: tier === "high", alpha: true, powerPreference: "high-performance", ...gl }}
              onCreated={(state) => {
                state.gl.domElement.addEventListener("webglcontextlost", (e) => {
                  e.preventDefault();
                  setBroken(true);
                });
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => {
                    setCanvasReady(true);
                    onReady?.();
                  }),
                );
                onCreated?.(state);
              }}
            >
              {children}
            </Canvas>
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
