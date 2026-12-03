"use client";

/**
 * Cycle de vie des ressources GPU créées à la main (géométries, matériaux, textures).
 * R3F libère ce qu'il crée lui-même via JSX, pas ce que l'on passe en props : on s'en charge ici.
 */
import { useEffect, useMemo } from "react";
import { disposeAll, type Disposable } from "./canvas";

export interface Built<T> {
  value: T;
  dispose: Disposable[];
}

/** Construit des ressources (une fois par jeu de dépendances) et les libère au démontage. */
export function useAssets<T>(build: () => Built<T>, deps: ReadonlyArray<unknown>): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const built = useMemo(build, deps);
  useEffect(() => () => disposeAll(built.dispose), [built]);
  return built.value;
}

/* Textures partagées entre plusieurs pièces de la salle (même chêne, même céramique) : comptage de références. */
type Shared = Record<string, unknown> | null;
const cache = new Map<string, { value: Shared; refs: number }>();

const disposeShared = (v: Shared) => {
  if (!v) return;
  disposeAll(Object.values(v).map((x) => (x && typeof (x as { dispose?: unknown }).dispose === "function" ? (x as { dispose: () => void }) : null)));
};

export function useSharedTextures<T extends Shared>(key: string, build: () => T): T {
  const value = useMemo(() => {
    const hit = cache.get(key);
    if (hit) return hit.value as T;
    const v = build();
    cache.set(key, { value: v, refs: 0 });
    return v;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    let e = cache.get(key);
    if (!e || e.value !== value) {
      e = { value, refs: 0 };
      cache.set(key, e);
    }
    const entry = e;
    entry.refs += 1;
    return () => {
      entry.refs -= 1;
      if (entry.refs <= 0) {
        if (cache.get(key) === entry) cache.delete(key);
        disposeShared(entry.value);
      }
    };
  }, [key, value]);
  return value;
}
