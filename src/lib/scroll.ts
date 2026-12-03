"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Progression [0..1] d'une section « collante » (hauteur > viewport) pendant qu'on la traverse.
 * Retourne une ref (pas de state → aucun re-render) à lire dans useFrame : `progress.current`.
 *
 *   const track = useRef<HTMLDivElement>(null);       // <div style="height:600vh"> … sticky stage … </div>
 *   const progress = useSectionProgress(track);
 */
export function useSectionProgress(target: RefObject<HTMLElement | null>) {
  const progress = useRef(0);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      progress.current = total <= 0 ? 0 : Math.min(1, Math.max(0, -r.top / total));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [target]);

  return progress;
}
