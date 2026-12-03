/**
 * Textures procédurales de la salle (aucune image réseau) : pierre de taille, plaque de laiton, bannière.
 * À appeler uniquement côté client (dans la scène 3D, montée après l'hydratation).
 */
import * as THREE from "three";

/* ─────────── utilitaires ─────────── */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bruit de valeur périodique (le motif se raccorde d'une tuile à l'autre). */
function makeValueNoise(freq: number, rnd: () => number) {
  const g = new Float32Array(freq * freq);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  return (u: number, v: number) => {
    const x = u * freq;
    const y = v * freq;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const m = (i: number) => ((i % freq) + freq) % freq;
    const a = g[m(y0) * freq + m(x0)];
    const b = g[m(y0) * freq + m(x0 + 1)];
    const c = g[m(y0 + 1) * freq + m(x0)];
    const d = g[m(y0 + 1) * freq + m(x0 + 1)];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function finish(tex: THREE.CanvasTexture, repeat = false) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/* ─────────── pierre de taille (sable) ─────────── */

/** Appareil de pierre régulier, joints fins, grain doux. Quasi blanche : la teinte vient du matériau. */
export function makeStoneTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(S, S);
  const px = img.data;
  const rnd = mulberry32(2046);
  const n1 = makeValueNoise(6, rnd);
  const n2 = makeValueNoise(18, rnd);
  const n3 = makeValueNoise(64, rnd);
  const ROW = 128; // hauteur d'une assise
  const BLOCK = 256; // largeur d'un bloc
  const tones = Array.from({ length: 8 }, () => 0.94 + (rnd() - 0.5) * 0.12);

  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / ROW);
    const stagger = (row % 2) * (BLOCK / 2);
    const jy = Math.min(y % ROW, ROW - (y % ROW));
    for (let x = 0; x < S; x++) {
      const xs = (x + stagger) % S;
      const block = row * 2 + Math.floor(xs / BLOCK);
      const jx = Math.min(xs % BLOCK, BLOCK - (xs % BLOCK));
      const u = x / S;
      const v = y / S;
      const n = 0.5 * n1(u, v) + 0.32 * n2(u, v) + 0.18 * n3(u, v);
      let val = tones[block % tones.length] * (0.8 + 0.3 * n);
      const joint = smooth(3.2, 0.4, Math.min(jy, jx));
      val *= 1 - 0.5 * joint;
      // petites cavités de grès
      const pit = n3(u * 3.1 + 0.37, v * 3.1 + 0.11);
      if (pit > 0.86) val *= 0.86;
      const i = (y * S + x) * 4;
      px[i] = Math.min(255, val * 255);
      px[i + 1] = Math.min(255, val * 250);
      px[i + 2] = Math.min(255, val * 242);
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finish(new THREE.CanvasTexture(canvas), true);
}

/* ─────────── plaque de laiton gravée ─────────── */

const SERIF = '"Spectral", "Iowan Old Style", "Palatino Linotype", Georgia, serif';
const SANS = '"Source Sans 3 Variable", "Source Sans 3", system-ui, sans-serif';

export function drawPlate(canvas: HTMLCanvasElement, titre: string, annee: string) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#e6c985");
  g.addColorStop(0.5, "#d4b068");
  g.addColorStop(1, "#bf9a52");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // liseré intérieur
  ctx.strokeStyle = "rgba(60,38,8,0.55)";
  ctx.lineWidth = Math.max(2, H * 0.025);
  ctx.strokeRect(H * 0.09, H * 0.12, W - H * 0.18, H * 0.76);
  // texte gravé
  ctx.fillStyle = "#2b1c07";
  ctx.textBaseline = "middle";
  const yearSize = Math.round(H * 0.27);
  ctx.font = `600 ${yearSize}px ${SANS}`;
  const yearW = ctx.measureText(annee).width;
  const padX = H * 0.34;
  ctx.textAlign = "left";
  ctx.fillText(annee, padX, H * 0.54);
  // séparateur
  const sepX = padX + yearW + H * 0.22;
  ctx.fillRect(sepX, H * 0.3, Math.max(2, H * 0.02), H * 0.4);
  // titre, réduit pour tenir dans la plaque
  const avail = W - sepX - H * 0.22 - padX;
  let size = Math.round(H * 0.4);
  ctx.font = `500 ${size}px ${SERIF}`;
  while (ctx.measureText(titre).width > avail && size > 14) {
    size -= 2;
    ctx.font = `500 ${size}px ${SERIF}`;
  }
  ctx.textAlign = "left";
  ctx.fillText(titre, sepX + H * 0.22, H * 0.53);
}

/* ─────────── bannière de salle ─────────── */

type Glyph = "sun" | "heart-pulse" | "antenna";

/** Tracés (repère 24×24) des icônes de l'interface, repris pour l'emblème de la bannière. */
const GLYPHS: Record<Glyph, { paths: string[]; circles?: [number, number, number][] }> = {
  sun: {
    circles: [[12, 12, 4]],
    paths: ["M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"],
  },
  "heart-pulse": {
    paths: [
      "M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z",
      "M3.2 12h6.3l.5-1 2 4.5 2-7 1.5 3.5h5.3",
    ],
  },
  antenna: {
    circles: [[12, 9, 2]],
    paths: [
      "M4.9 16.1C1 12.2 1 5.8 4.9 1.9M7.8 4.7a6.1 6.1 0 0 0-.8 7.5M16.2 4.7a6.1 6.1 0 0 1 .8 7.5M19.1 1.9a10.1 10.1 0 0 1 0 14.2",
      "M12 11v11M8 22h8",
    ],
  },
};

function shade(hex: string, k: number, mix = "#0b0b0f") {
  const a = new THREE.Color(hex);
  const b = new THREE.Color(mix);
  return "#" + a.lerp(b, k).getHexString();
}

export function makeBannerTexture(teinte: string, glyph: Glyph, numero: string): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, shade(teinte, 0.52));
  g.addColorStop(1, shade(teinte, 0.74));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // trame du tissu
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = "#000";
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
  ctx.globalAlpha = 1;
  // ourlet
  ctx.strokeStyle = "rgba(239,219,160,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  // emblème
  const def = GLYPHS[glyph];
  ctx.save();
  const scale = 7.2;
  ctx.translate(W / 2 - 12 * scale, 150);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#f3ebd8";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of def.paths) ctx.stroke(new Path2D(d));
  for (const [cx, cy, r] of def.circles ?? []) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // numéro de salle
  ctx.fillStyle = "rgba(243,235,216,0.92)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 120px ${SERIF}`;
  ctx.fillText(numero, W / 2, 470);
  ctx.fillStyle = "rgba(239,219,160,0.75)";
  ctx.fillRect(W / 2 - 34, 540, 68, 3);
  return finish(new THREE.CanvasTexture(canvas));
}

/** Famille de polices à charger avant de (re)dessiner une plaque. */
export const PLATE_FONT_LOADS = ['500 48px "Spectral"', '600 48px "Source Sans 3 Variable"'];
