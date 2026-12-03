/**
 * Textures 100 % procédurales (canvas 2D) de la galerie d'accueil : aucune ressource réseau.
 * À appeler côté client uniquement (la scène 3D est chargée avec ssr:false).
 */
import * as THREE from "three";

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function make(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas 2D indisponible");
  return [c, ctx];
}

function texture(c: HTMLCanvasElement, opts: { srgb?: boolean; repeat?: boolean } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Enduit de sable : carte de couleur + carte de relief (tuile sans couture, ≈ 3 m par motif). */
export function plasterTextures(base = "#d3c09f", seed = 7) {
  const S = 256;
  const [c, g] = make(S, S);
  const [cb, gb] = make(S, S);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  gb.fillStyle = "#808080";
  gb.fillRect(0, 0, S, S);

  // grandes taches douces (répétées sur les bords pour que la tuile se raccorde)
  for (let i = 0; i < 40; i++) {
    const x = r() * S;
    const y = r() * S;
    const rad = 18 + r() * 46;
    const light = r() > 0.5;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, light ? "rgba(255,244,220,0.11)" : "rgba(92,66,40,0.11)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
  }
  // grain
  for (let i = 0; i < 4200; i++) {
    const x = r() * S;
    const y = r() * S;
    const v = r();
    const s = 1 + ((r() * 1.2) | 0);
    g.fillStyle = v > 0.5 ? "rgba(255,246,226,0.09)" : "rgba(70,48,28,0.10)";
    g.fillRect(x, y, s, s);
    gb.fillStyle = v > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)";
    gb.fillRect(x, y, s, s);
  }
  return { map: texture(c, { repeat: true }), bump: texture(cb, { srgb: false, repeat: true }) };
}

/** Porte verte patinée : verdigris, coulures verticales, panneaux creusés. */
export function patinaTexture(seed = 3) {
  const W = 256;
  const H = 512;
  const [c, g] = make(W, H);
  const r = rng(seed);
  g.fillStyle = "#41725f";
  g.fillRect(0, 0, W, H);
  // dégradé vertical : plus sombre en bas (poussière), plus clair en haut
  const v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, "rgba(163,203,182,0.16)");
  v.addColorStop(0.55, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(20,28,24,0.34)");
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  // coulures
  for (let i = 0; i < 90; i++) {
    const x = r() * W;
    const y = r() * H * 0.8;
    const len = 30 + r() * 180;
    const w = 1 + r() * 3;
    g.fillStyle = r() > 0.5 ? "rgba(163,203,182,0.13)" : "rgba(14,36,28,0.16)";
    g.fillRect(x, y, w, len);
  }
  // taches de verdigris
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(190,226,206,0.10)" : "rgba(12,30,24,0.12)";
    g.beginPath();
    g.arc(r() * W, r() * H, 1 + r() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // panneaux : filets clairs et sombres
  g.lineWidth = 3;
  const panel = (x: number, y: number, w: number, h: number) => {
    g.strokeStyle = "rgba(10,28,22,0.55)";
    g.strokeRect(x, y, w, h);
    g.strokeStyle = "rgba(190,226,206,0.22)";
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
  };
  panel(28, 28, W - 56, 190);
  panel(28, 238, W - 56, 246);
  return texture(c);
}

/** Halo radial blanc → transparent (à teinter via la couleur du matériau, mélange additif). */
export function glowTexture(size = 128, hard = 0) {
  const [c, g] = make(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(Math.min(0.9, 0.18 + hard), "rgba(255,255,255,0.55)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return texture(c);
}

/** Ombre portée douce sous un objet (noir → transparent). */
export function shadowTexture(size = 128) {
  const [c, g] = make(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, "rgba(0,0,0,0.72)");
  gr.addColorStop(0.55, "rgba(0,0,0,0.32)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return texture(c);
}

/**
 * Fond lumineux d'une salle vue par une arche : couleur de la salle au centre-bas, sombre en haut et sur les bords.
 * Le matériau l'affiche sans éclairage (meshBasicMaterial) : la salle « brille » derrière l'ouverture.
 */
export function roomGlowTexture(hex: string) {
  const W = 128;
  const H = 256;
  const [c, g] = make(W, H);
  g.fillStyle = "#0b0b0f";
  g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, H * 0.78, 4, W / 2, H * 0.78, H * 0.78);
  gr.addColorStop(0, hex);
  gr.addColorStop(0.5, hex + "aa");
  gr.addColorStop(1, hex + "00");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // lumière du fond, plus claire
  const gr2 = g.createRadialGradient(W / 2, H * 0.74, 0, W / 2, H * 0.74, W * 0.5);
  gr2.addColorStop(0, "rgba(255,246,226,0.55)");
  gr2.addColorStop(1, "rgba(255,246,226,0)");
  g.fillStyle = gr2;
  g.fillRect(0, 0, W, H);
  return texture(c);
}

/** Dégradé vertical (haut sombre → bas chaud), pour le fond des travées latérales. */
export function alcoveTexture(hex = "#e3bf9e") {
  const W = 8;
  const H = 128;
  const [c, g] = make(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#0b0b0f");
  gr.addColorStop(0.5, "#241d17");
  gr.addColorStop(1, hex);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  return texture(c);
}

/** Plaque de laiton gravée d'un numéro (clé de voûte d'une arche : « 01 », « 02 »…). */
export function plaqueTexture(text: string) {
  const W = 128;
  const H = 88;
  const [c, g] = make(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#dcb86a");
  gr.addColorStop(0.5, "#c79d48");
  gr.addColorStop(1, "#a9812f");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(20,20,27,0.55)";
  g.lineWidth = 4;
  g.strokeRect(5, 5, W - 10, H - 10);
  g.fillStyle = "#14141b";
  g.font = "600 50px Georgia, 'Times New Roman', serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, W / 2, H / 2 + 3);
  return texture(c);
}
