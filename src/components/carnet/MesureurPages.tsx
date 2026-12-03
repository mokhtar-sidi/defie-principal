"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { DoublePageCarnet } from "./doublesPages";
import styles from "./Livre.module.css";

/**
 * Mesure, hors de vue, la hauteur naturelle de chaque page du carnet (à la largeur réelle d'une demi-page)
 * et remonte la plus grande : le livre garde ainsi la même hauteur à chaque tourne-page, comme un vrai livre,
 * quelle que soit la longueur des textes ou la largeur de l'écran.
 * Les répliques sont invisibles, inertes et cachées aux lecteurs d'écran ; elles n'ont ni id ni titre.
 */
export function MesureurPages({
  doubles,
  rendre,
  onHauteur,
}: {
  doubles: DoublePageCarnet[];
  /** Réplique d'une page, sans réflexion (la zone d'écriture a une hauteur propre, indépendante de son texte). */
  rendre: (cote: "gauche" | "droite", double: DoublePageCarnet) => ReactNode;
  onHauteur: (pixels: number) => void;
}) {
  const racine = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = racine.current;
    if (!el) return;
    const pages = Array.from(el.querySelectorAll<HTMLElement>("[data-cote]"));
    const calculer = () => {
      const plusHaute = pages.reduce((max, page) => Math.max(max, page.getBoundingClientRect().height), 0);
      if (plusHaute > 0) onHauteur(Math.ceil(plusHaute));
    };
    calculer();
    if (typeof ResizeObserver === "undefined") return;
    const observateur = new ResizeObserver(calculer);
    pages.forEach((page) => observateur.observe(page));
    return () => observateur.disconnect();
  }, [doubles, onHauteur]);

  return (
    <div ref={racine} className={styles.mesureur} aria-hidden="true" inert data-mesure="">
      {doubles.map((double) => (
        <div key={double.cle}>
          {rendre("gauche", double)}
          {rendre("droite", double)}
        </div>
      ))}
    </div>
  );
}
