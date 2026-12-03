"use client";

/**
 * Ambiance sonore SYNTHÉTIQUE (Web Audio) : aucun fichier audio, aucune requête réseau.
 * Désactivée par défaut, jamais mémorisée : toujours coupée au chargement de la page.
 *
 *   const { supported, on, toggle, setOn } = useAmbient();   // dans un composant client
 *   duck(true) / duck(false);                                 // hors React : baisse l'ambiance pendant une narration
 *
 * Un seul AudioContext est partagé par toutes les pages ; il n'est créé qu'au premier passage à « activé »
 * (geste de l'utilisateur). Graphe :
 *   (a) souffle de salle : bruit brun, passe-bas ~350 Hz
 *   (b) bourdon lent : deux sinus (110 Hz et 164,8 Hz) dont le gain ondule (LFO ~0,05 Hz)
 *   (c) rare tintement métallique (deux sinus aigus, enveloppe courte), toutes les 18 à 40 s
 *   → fondu (1,5 s) → duck (30 % pendant une narration) → niveau général modeste (0,22).
 */
import { useMemo, useSyncExternalStore } from "react";

const NIVEAU = 0.22; // gain maître final (≤ 0,25)
const FONDU_S = 1.5; // fondu à l'activation / désactivation
const DUCK_NIVEAU = 0.3; // part du volume conservée pendant une narration
const DUCK_S = 0.4;
const TINTEMENT_MIN_MS = 18_000;
const TINTEMENT_MAX_MS = 40_000;

/* ───────────── état partagé (useSyncExternalStore, compatible SSR) ───────────── */

interface EtatAmbiance {
  supported: boolean;
  on: boolean;
}

type AudioCtor = typeof AudioContext;

function trouverContexte(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

const ETAT_SERVEUR: EtatAmbiance = { supported: false, on: false };
let etat: EtatAmbiance = { supported: trouverContexte() !== null, on: false };
const abonnes = new Set<() => void>();

function changer(patch: Partial<EtatAmbiance>) {
  etat = { ...etat, ...patch };
  abonnes.forEach((f) => f());
}

function subscribe(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}
const lireEtat = () => etat;
const lireEtatServeur = () => ETAT_SERVEUR;

/* ───────────── moteur audio (singleton de module) ───────────── */

interface Graphe {
  fade: GainNode; // 0 ↔ 1 : fondu d'activation
  duck: GainNode; // 1 ↔ 0,3 : baisse pendant une narration
  sources: AudioScheduledSourceNode[]; // à arrêter au nettoyage
  noeuds: AudioNode[]; // à déconnecter au nettoyage
  tintements: Set<AudioScheduledSourceNode>; // tintements en cours
}

let ctx: AudioContext | null = null;
let graphe: Graphe | null = null;
let attenue = false; // duck demandé (mémorisé même si l'ambiance est coupée)
let minuteurTintement: number | undefined;
let minuteurNettoyage: number | undefined;
let visibiliteLiee = false;

/** Rampe linéaire depuis la valeur COURANTE (pas de saut si une rampe est déjà en cours). */
function rampe(param: AudioParam, cible: number, secondes: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (typeof param.cancelAndHoldAtTime === "function") {
    param.cancelAndHoldAtTime(t);
  } else {
    const v = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
  }
  param.linearRampToValueAtTime(cible, t + secondes);
}

/** Bruit brun en boucle ; le raccord fin/début est un fondu enchaîné à puissance constante (pas de claquement). */
function bruitBrun(c: AudioContext, secondes = 8): AudioBuffer {
  const fs = c.sampleRate;
  const n = Math.floor(secondes * fs);
  const raccord = Math.floor(0.75 * fs);
  const brut = new Float32Array(n + raccord);
  let dernier = 0;
  for (let i = 0; i < brut.length; i++) {
    dernier = (dernier + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    brut[i] = dernier * 3.5;
  }
  const buffer = c.createBuffer(1, n, fs);
  const d = buffer.getChannelData(0);
  d.set(brut.subarray(0, n));
  for (let i = 0; i < raccord; i++) {
    const t = (i / raccord) * (Math.PI / 2);
    d[i] = brut[i] * Math.sin(t) + brut[n + i] * Math.cos(t);
  }
  return buffer;
}

function construire(c: AudioContext): Graphe {
  const sources: AudioScheduledSourceNode[] = [];
  const noeuds: AudioNode[] = [];
  const gain = (valeur: number) => {
    const g = c.createGain();
    g.gain.value = valeur;
    noeuds.push(g);
    return g;
  };

  // Chaîne de sortie : fade → duck → niveau → haut-parleurs
  const sortie = gain(NIVEAU);
  const duckNode = gain(attenue ? DUCK_NIVEAU : 1);
  const fade = gain(0);
  fade.connect(duckNode);
  duckNode.connect(sortie);
  sortie.connect(c.destination);

  // (a) souffle de salle : bruit brun filtré passe-bas
  const souffle = c.createBufferSource();
  souffle.buffer = bruitBrun(c);
  souffle.loop = true;
  const passeBas = c.createBiquadFilter();
  passeBas.type = "lowpass";
  passeBas.frequency.value = 350;
  passeBas.Q.value = 0.5;
  const niveauSouffle = gain(0.45);
  souffle.connect(passeBas);
  passeBas.connect(niveauSouffle);
  niveauSouffle.connect(fade);
  noeuds.push(passeBas);
  sources.push(souffle);

  // (b) bourdon lent : deux sinus, gain modulé par un LFO très lent (~0,05 Hz)
  const bourdon: Array<[number, number]> = [
    [110, 0.05],
    [164.8, 0.037],
  ];
  for (const [freq, freqLfo] of bourdon) {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const niveau = gain(0.12); // gain de base ; le LFO le fait varier de 0,04 à 0,20
    const lfo = c.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = freqLfo;
    const profondeur = gain(0.08);
    lfo.connect(profondeur);
    profondeur.connect(niveau.gain);
    osc.connect(niveau);
    niveau.connect(fade);
    sources.push(osc, lfo);
  }
  sources.forEach((s) => s.start());

  return { fade, duck: duckNode, sources, noeuds, tintements: new Set() };
}

/** (c) Tintement métallique discret : deux sinus aigus non harmoniques, enveloppe courte (clin d'œil à la clé). */
function tinter() {
  const g = graphe;
  const c = ctx;
  if (!g || !c || c.state !== "running" || document.hidden) return;
  const base = [1568, 1760, 2093, 2349][Math.floor(Math.random() * 4)];
  const t0 = c.currentTime + 0.03;
  const partiels: Array<[number, number, number]> = [
    [base, 0.09, 1.2], // fréquence, crête, durée
    [base * 2.76, 0.035, 0.5],
  ];
  for (const [freq, crete, duree] of partiels) {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(crete, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
    osc.connect(env);
    env.connect(g.fade);
    g.tintements.add(osc);
    osc.onended = () => {
      g.tintements.delete(osc);
      osc.disconnect();
      env.disconnect();
    };
    osc.start(t0);
    osc.stop(t0 + duree + 0.05);
  }
}

function programmerTintement() {
  window.clearTimeout(minuteurTintement);
  const delai = TINTEMENT_MIN_MS + Math.random() * (TINTEMENT_MAX_MS - TINTEMENT_MIN_MS);
  minuteurTintement = window.setTimeout(() => {
    tinter();
    programmerTintement();
  }, delai);
}

function nettoyer(g: Graphe) {
  g.sources.forEach((s) => {
    try {
      s.stop();
    } catch {
      /* déjà arrêtée */
    }
  });
  g.tintements.forEach((s) => {
    try {
      s.stop();
    } catch {
      /* déjà arrêtée */
    }
  });
  g.sources.forEach((s) => s.disconnect());
  g.noeuds.forEach((n) => n.disconnect());
  g.sources.length = 0;
  g.noeuds.length = 0;
  g.tintements.clear();
}

/** Onglet masqué : on suspend le contexte ; au retour, on reprend seulement si l'ambiance est active. */
function surVisibilite() {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend().catch(() => {});
  else if (etat.on) void ctx.resume().catch(() => {});
}

function activer() {
  if (etat.on) return;
  const Ctor = trouverContexte();
  if (!Ctor) return;
  try {
    if (!ctx) ctx = new Ctor();
  } catch {
    changer({ supported: false, on: false });
    return;
  }
  if (!visibiliteLiee) {
    visibiliteLiee = true;
    document.addEventListener("visibilitychange", surVisibilite);
  }
  window.clearTimeout(minuteurNettoyage);
  if (!graphe) {
    try {
      graphe = construire(ctx);
    } catch {
      changer({ supported: false, on: false });
      return;
    }
  }
  void ctx.resume().catch(() => {});
  rampe(graphe.fade.gain, 1, FONDU_S);
  programmerTintement();
  changer({ on: true });
}

function desactiver() {
  if (!etat.on) return;
  changer({ on: false });
  window.clearTimeout(minuteurTintement);
  const g = graphe;
  const c = ctx;
  if (!g || !c) return;
  rampe(g.fade.gain, 0, FONDU_S);
  // Une fois le fondu terminé : arrêt des nœuds, puis le contexte est mis en veille (il reste partagé)
  window.clearTimeout(minuteurNettoyage);
  minuteurNettoyage = window.setTimeout(() => {
    nettoyer(g);
    if (graphe === g) graphe = null;
    void c.suspend().catch(() => {});
  }, FONDU_S * 1000 + 120);
}

function reglerActif(v: boolean) {
  if (v) activer();
  else desactiver();
}

function basculer() {
  reglerActif(!etat.on);
}

/**
 * Baisse l'ambiance à 30 % (0,4 s) pendant qu'une narration parle, puis la rétablit.
 * Utilisable hors React ; sans effet audible si l'ambiance est coupée (l'état est retenu pour l'activation suivante).
 */
export function duck(active: boolean) {
  attenue = active;
  if (ctx && graphe) rampe(graphe.duck.gain, active ? DUCK_NIVEAU : 1, DUCK_S);
}

/** État de l'ambiance + commandes. `supported` est faux côté serveur et si Web Audio est absent. */
export function useAmbient(): { supported: boolean; on: boolean; toggle: () => void; setOn: (v: boolean) => void } {
  const { supported, on } = useSyncExternalStore(subscribe, lireEtat, lireEtatServeur);
  return useMemo(() => ({ supported, on, toggle: basculer, setOn: reglerActif }), [supported, on]);
}
