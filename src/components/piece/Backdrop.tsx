"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useQuality } from "@/lib/quality";
import styles from "./Backdrop.module.css";

/**
 * Fond de galerie : mur sombre, halo teinté derrière le cartel, filet de laiton entre l'objet et le cartel.
 * Léger parallaxe au défilement (les calques glissent à des vitesses différentes) ; rien si « réduire les animations ».
 */
export default function Backdrop() {
  const root = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useQuality();

  useGSAP(
    () => {
      const el = root.current;
      const host = el?.parentElement;
      if (!el || !host || reducedMotion) return;
      el.querySelectorAll<HTMLElement>("[data-depth]").forEach((layer) => {
        const depth = Number(layer.dataset.depth ?? 0);
        gsap.fromTo(
          layer,
          { y: 0 },
          {
            y: () => -depth * 180,
            ease: "none",
            scrollTrigger: { trigger: host, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
          },
        );
      });
    },
    { scope: root, dependencies: [reducedMotion] },
  );

  return (
    <div ref={root} className={styles.root} aria-hidden="true">
      <div className={styles.wall} />
      <div className={styles.halo} data-depth="0.45" />
      <div className={styles.glow} data-depth="0.2" />
      <div className={styles.line} data-depth="0.12" />
    </div>
  );
}
