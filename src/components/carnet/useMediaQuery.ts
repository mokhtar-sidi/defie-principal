"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Écoute une media query. Faux au rendu serveur et à l'hydratation, puis exact. */
export function useMediaQuery(requete: string): boolean {
  const abonner = useCallback(
    (rappel: () => void) => {
      const mq = window.matchMedia(requete);
      mq.addEventListener("change", rappel);
      return () => mq.removeEventListener("change", rappel);
    },
    [requete],
  );
  return useSyncExternalStore(
    abonner,
    () => window.matchMedia(requete).matches,
    () => false,
  );
}
