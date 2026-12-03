"use client";

/**
 * Narration vocale « sur demande » (synthèse vocale du navigateur, aucun fichier audio).
 *  - disponible UNIQUEMENT si une voix française existe (écoute `voiceschanged`, avec quelques relances) ;
 *  - ne démarre jamais seule : `play()` n'est appelé que par un clic ;
 *  - lecture phrase par phrase : la pause annule la phrase en cours et `resume()` la reprend au début de cette phrase
 *    (fiable sur tous les navigateurs, y compris ceux qui ne gèrent pas `speechSynthesis.pause()`) ;
 *  - s'arrête au changement d'étape (`resetKey`), au démontage et à la fermeture de la page ;
 *  - la durée et la barre de progression sont ESTIMÉES (nombre de caractères) ; la barre ne dépasse jamais la phrase en cours.
 * `onSpeakingChange(true|false)` est appelé quand la voix parle / se tait (pour baisser le son d'ambiance).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type NarrationStatus = "idle" | "playing" | "paused";

/** Caractères prononcés par seconde à vitesse 1 (estimation pour le français). */
const CPS = 14;
const RATE = 0.95;
const DUREE_MIN_PHRASE = 1.4;

export interface Narration {
  /** Une voix française est disponible : le lecteur peut s'afficher. */
  available: boolean;
  status: NarrationStatus;
  /** Index de la phrase en cours (0 au repos). */
  index: number;
  /** Secondes écoulées / totales (estimées). */
  elapsed: number;
  total: number;
  /** 0..1 (estimée). */
  progress: number;
  /** Message d'état pour une zone `aria-live`. */
  message: string;
  play: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  toggle: () => void;
}

function getSynth(): SpeechSynthesis | null {
  if (typeof window === "undefined") return null;
  try {
    return window.speechSynthesis ?? null;
  } catch {
    return null;
  }
}

function choisirVoix(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  let voix: SpeechSynthesisVoice[] = [];
  try {
    voix = synth.getVoices();
  } catch {
    return null;
  }
  const fr = voix.filter((v) => /^fr([-_]|$)/i.test(v.lang));
  if (fr.length === 0) return null;
  // fr-FR d'abord, puis voix locale (hors ligne), puis voix par défaut
  const score = (v: SpeechSynthesisVoice) => (/^fr[-_]fr$/i.test(v.lang) ? 4 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0);
  return fr.reduce((meilleure, v) => (score(v) > score(meilleure) ? v : meilleure), fr[0]);
}

function useVoixFrancaise(): SpeechSynthesisVoice | null {
  const [voix, setVoix] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    let essais = 0;
    let minuterie = 0;
    let lie: SpeechSynthesis | null = null;
    const maj = () => {
      const synth = getSynth();
      if (synth !== lie) {
        lie?.removeEventListener?.("voiceschanged", maj);
        synth?.addEventListener?.("voiceschanged", maj);
        lie = synth;
      }
      const v = synth ? choisirVoix(synth) : null;
      setVoix((prev) => (prev?.voiceURI === v?.voiceURI && prev?.lang === v?.lang ? prev : v));
      return v !== null;
    };
    maj();
    // Certains navigateurs n'émettent jamais `voiceschanged` : on relance quelques fois.
    const relance = () => {
      if (maj() || ++essais > 16) return;
      minuterie = window.setTimeout(relance, 500);
    };
    minuterie = window.setTimeout(relance, 500);
    return () => {
      window.clearTimeout(minuterie);
      lie?.removeEventListener?.("voiceschanged", maj);
    };
  }, []);
  return voix;
}

/** Les espaces insécables et doubles n'apportent rien à la voix. */
const pourLaVoix = (s: string) => s.replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

export function useNarration(
  phrases: string[],
  resetKey: unknown,
  options?: { onSpeakingChange?: (parle: boolean) => void },
): Narration {
  const voix = useVoixFrancaise();
  const available = voix !== null;
  const [status, setStatus] = useState<NarrationStatus>("idle");
  const [index, setIndex] = useState(0);
  const [horloge, setHorloge] = useState(0);
  const [message, setMessage] = useState("");

  const textes = useMemo(() => phrases.map(pourLaVoix), [phrases]);
  const durees = useMemo(() => textes.map((t) => Math.max(DUREE_MIN_PHRASE, t.length / (CPS * RATE))), [textes]);
  const total = useMemo(() => durees.reduce((a, b) => a + b, 0), [durees]);

  // Valeurs lues par les rappels asynchrones (évite les fermetures périmées).
  const jeton = useRef(0); // invalide les rappels d'une lecture annulée
  const voixRef = useRef(voix);
  const textesRef = useRef(textes);
  const indexRef = useRef(0);
  const debutRef = useRef(0);
  const veilleRef = useRef(0);
  const enonceRef = useRef<SpeechSynthesisUtterance | null>(null); // référence : Chrome ramasse sinon l'énoncé avant `onend`
  const rappelRef = useRef(options?.onSpeakingChange);
  useEffect(() => {
    voixRef.current = voix;
    textesRef.current = textes;
    rappelRef.current = options?.onSpeakingChange;
  });

  /** Coupe la voix, mais seulement si cette narration parle : on ne touche pas au moteur vocal sinon. */
  const annuler = useCallback(() => {
    jeton.current += 1;
    window.clearTimeout(veilleRef.current);
    const parlait = enonceRef.current !== null;
    enonceRef.current = null;
    if (!parlait) return;
    try {
      getSynth()?.cancel();
    } catch {
      /* rien à annuler */
    }
  }, []);

  const aller = useCallback((i: number) => {
    indexRef.current = i;
    setIndex(i);
    setHorloge(0);
  }, []);

  const parlerRef = useRef<(i: number, delai?: number) => void>(() => {});
  const parler = useCallback(
    (i: number, delai = 0) => {
      const synth = getSynth();
      const v = voixRef.current;
      if (!synth || !v) return;
      const id = ++jeton.current;
      window.clearTimeout(veilleRef.current);
      aller(i);
      setStatus("playing");
      debutRef.current = performance.now();

      const echec = () => {
        annuler();
        setStatus("idle");
        aller(0);
        setMessage("La lecture audio n’a pas pu démarrer. Le récit reste disponible en texte.");
      };
      const dire = () => {
        if (id !== jeton.current) return;
        const u = new SpeechSynthesisUtterance(textesRef.current[i] ?? "");
        u.lang = "fr-FR";
        u.voice = v;
        u.rate = RATE;
        u.onstart = () => {
          if (id !== jeton.current) return;
          window.clearTimeout(veilleRef.current);
          debutRef.current = performance.now();
        };
        u.onend = () => {
          if (id !== jeton.current) return;
          if (i + 1 < textesRef.current.length) {
            parlerRef.current(i + 1);
          } else {
            enonceRef.current = null;
            setStatus("idle");
            aller(0);
            setMessage("Lecture terminée.");
          }
        };
        u.onerror = (e) => {
          if (id !== jeton.current) return;
          if (e.error === "canceled" || e.error === "interrupted") return;
          echec();
        };
        enonceRef.current = u;
        try {
          synth.speak(u);
        } catch {
          echec();
          return;
        }
        // Garde-fou : si le moteur ne démarre jamais, on rend la main plutôt que d'afficher un lecteur « mort ».
        veilleRef.current = window.setTimeout(() => {
          if (id === jeton.current) echec();
        }, 7000);
      };
      if (delai > 0) window.setTimeout(dire, delai);
      else dire();
    },
    [aller, annuler],
  );
  useEffect(() => {
    parlerRef.current = parler;
  }, [parler]);

  const play = useCallback(() => {
    if (!voixRef.current) return;
    setMessage("Lecture du récit en cours.");
    parler(0);
  }, [parler]);

  const pause = useCallback(() => {
    annuler();
    setStatus("paused");
    setMessage("Lecture en pause.");
  }, [annuler]);

  const resume = useCallback(() => {
    setMessage("Lecture reprise.");
    parler(indexRef.current, 70);
  }, [parler]);

  const stop = useCallback(() => {
    annuler();
    setStatus("idle");
    aller(0);
    setMessage("Lecture arrêtée.");
  }, [annuler, aller]);

  const toggle = useCallback(() => {
    if (status === "playing") pause();
    else if (status === "paused") resume();
    else play();
  }, [status, pause, resume, play]);

  // Changement d'étape : on se tait, sans annonce (le focus passe au titre de la nouvelle étape).
  useEffect(() => {
    annuler();
    setStatus("idle");
    aller(0);
    setMessage("");
  }, [resetKey, annuler, aller]);

  // La voix disparaît (changement de périphérique…) : on arrête proprement.
  useEffect(() => {
    if (!available && status !== "idle") {
      annuler();
      setStatus("idle");
      aller(0);
    }
  }, [available, status, annuler, aller]);

  // Sortie de la page : la voix ne doit jamais continuer ailleurs.
  useEffect(() => {
    const couper = () => {
      if (enonceRef.current === null) return;
      try {
        getSynth()?.cancel();
      } catch {
        /* rien */
      }
    };
    window.addEventListener("pagehide", couper);
    window.addEventListener("beforeunload", couper);
    return () => {
      window.removeEventListener("pagehide", couper);
      window.removeEventListener("beforeunload", couper);
      jeton.current += 1;
      window.clearTimeout(veilleRef.current);
      couper();
    };
  }, []);

  // Horloge estimée de la phrase en cours (4 images par seconde suffisent, la barre est adoucie en CSS).
  useEffect(() => {
    if (status !== "playing") return;
    const t = window.setInterval(() => setHorloge((performance.now() - debutRef.current) / 1000), 250);
    return () => window.clearInterval(t);
  }, [status, index]);

  // Son d'ambiance : baisse pendant que la voix parle.
  useEffect(() => {
    if (status !== "playing") return;
    rappelRef.current?.(true);
    return () => rappelRef.current?.(false);
  }, [status]);

  const ecoule =
    status === "idle"
      ? 0
      : durees.slice(0, index).reduce((a, b) => a + b, 0) + Math.min(horloge, durees[index] ?? 0);

  return {
    available,
    status,
    index,
    elapsed: ecoule,
    total,
    progress: total > 0 ? Math.min(1, ecoule / total) : 0,
    message,
    play,
    pause,
    resume,
    stop,
    toggle,
  };
}
