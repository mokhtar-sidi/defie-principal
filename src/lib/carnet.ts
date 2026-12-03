"use client";

/**
 * Carnet de visite — persistance locale (localStorage), compatible SSR.
 * Usage :  const carnet = useCarnet();  carnet.toggle(slug);  carnet.has(slug);
 * `carnet.ready` vaut false jusqu'à l'hydratation côté client (évite les flashs d'état).
 */
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { doublePage, getPiece } from "@/data/collection";

const STORAGE_KEY = "memoires2046:carnet:v1";

export interface CarnetEntry {
  slug: string;
  ajouteLe: number;
}

export interface CarnetState {
  version: 1;
  pieces: CarnetEntry[];
  /**
   * Réflexion par double page, rangée sous le slug de la pièce HISTORIQUE quand on passe le slug
   * d'une pièce appariée ; tout autre identifiant est stocké TEL QUEL (ex. identifiant de paire
   * `futur:<slug>` utilisé par l'écran carnet). 600 caractères maximum.
   */
  reflexions: Record<string, string>;
  /** Mot de la fin, en dernière page. */
  motFinal: string;
}

const VIDE: CarnetState = { version: 1, pieces: [], reflexions: {}, motFinal: "" };

let state: CarnetState = VIDE;
let loaded = false;
const listeners = new Set<() => void>();

function lire(): CarnetState {
  if (typeof window === "undefined") return VIDE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return VIDE;
    const data = JSON.parse(raw) as Partial<CarnetState>;
    if (data.version !== 1 || !Array.isArray(data.pieces)) return VIDE;
    return {
      version: 1,
      pieces: data.pieces.filter((p) => p && typeof p.slug === "string" && getPiece(p.slug)),
      reflexions: typeof data.reflexions === "object" && data.reflexions ? data.reflexions : {},
      motFinal: typeof data.motFinal === "string" ? data.motFinal : "",
    };
  } catch {
    return VIDE;
  }
}

function ecrire(next: CarnetState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* navigation privée / quota : le carnet reste en mémoire pour la session */
  }
  listeners.forEach((l) => l());
}

function charger() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = lire();
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = lire();
      listeners.forEach((l) => l());
    }
  });
}

function subscribe(cb: () => void) {
  charger();
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const getSnapshot = () => {
  charger();
  return state;
};
const getServerSnapshot = () => VIDE;

// Indicateur d'hydratation (false au rendu serveur et au premier rendu client)
const subscribeReady = () => () => {};
const getReady = () => true;
const getReadyServer = () => false;

export function useCarnet() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(subscribeReady, getReady, getReadyServer);

  const has = useCallback((slug: string) => s.pieces.some((p) => p.slug === slug), [s]);

  const add = useCallback((slug: string) => {
    if (!getPiece(slug) || state.pieces.some((p) => p.slug === slug)) return;
    ecrire({ ...state, pieces: [...state.pieces, { slug, ajouteLe: Date.now() }] });
  }, []);

  const remove = useCallback((slug: string) => {
    ecrire({ ...state, pieces: state.pieces.filter((p) => p.slug !== slug) });
  }, []);

  const toggle = useCallback(
    (slug: string) => {
      if (state.pieces.some((p) => p.slug === slug)) remove(slug);
      else add(slug);
    },
    [add, remove],
  );

  /**
   * Une réflexion par paire, rangée sous le slug de la pièce historique (`doublePage`).
   * Un identifiant qui n'est pas un slug de pièce (ex. `futur:<slug>`) est utilisé tel quel :
   * reflexion("futur:x") / setReflexion("futur:x", texte) lisent et écrivent sous "futur:x".
   */
  const cleReflexion = (slug: string) => doublePage(slug)?.historique.slug ?? slug;

  const reflexion = useCallback((slug: string) => s.reflexions[cleReflexion(slug)] ?? "", [s]);

  const setReflexion = useCallback((slug: string, texte: string) => {
    const k = cleReflexion(slug);
    ecrire({ ...state, reflexions: { ...state.reflexions, [k]: texte.slice(0, 600) } });
  }, []);

  const setMotFinal = useCallback((texte: string) => {
    ecrire({ ...state, motFinal: texte.slice(0, 600) });
  }, []);

  const vider = useCallback(() => ecrire({ ...VIDE }), []);

  return useMemo(
    () => ({
      ready,
      slugs: s.pieces.map((p) => p.slug),
      entries: s.pieces,
      count: s.pieces.length,
      motFinal: s.motFinal,
      has,
      add,
      remove,
      toggle,
      reflexion,
      setReflexion,
      setMotFinal,
      vider,
    }),
    [ready, s, has, add, remove, toggle, reflexion, setReflexion, setMotFinal, vider],
  );
}
