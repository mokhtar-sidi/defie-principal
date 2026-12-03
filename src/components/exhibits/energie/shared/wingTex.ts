/** Textures de voilure : cellules solaires bleu nuit, film blanc nervuré, sergé de carbone, feutre. */
import * as THREE from "three";
import { clamp01, makeCanvas, makeNoise, mix, rng, toTexture } from "./tex";

/**
 * Nappe de cellules monocristallines (coins coupés, barres collectrices, doigts) sur fond de film blanc.
 * u : le long de l'envergure (cols cellules par motif) ; v : sur toute la largeur de la zone cellulée (rows rangées).
 * Renvoie la texture et le rapport largeur/hauteur d'une cellule en pixels (1 = carrée).
 */
export function makeWingCells(cols = 16, rows = 14, cell = 32, margin = 12) {
  const w = cols * cell;
  const h = rows * cell + margin * 2;
  const { c, g } = makeCanvas(w, h);
  const r = rng(61);
  // film blanc de fond (joints entre cellules et marges)
  g.fillStyle = "#b4b9c6";
  g.fillRect(0, 0, w, h);
  const gap = 1.6;
  const cut = cell * 0.13;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cell + gap / 2;
      const y = margin + j * cell + gap / 2;
      const s = cell - gap;
      const v = r();
      const tone = v * 22;
      const grad = g.createLinearGradient(x, y, x + s, y + s);
      grad.addColorStop(0, `rgb(${11 + tone * 0.35},${21 + tone * 0.8},${72 + tone * 1.9})`);
      grad.addColorStop(1, `rgb(${6 + tone * 0.3},${13 + tone * 0.6},${45 + tone * 1.4})`);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x + cut, y);
      g.lineTo(x + s - cut, y);
      g.lineTo(x + s, y + cut);
      g.lineTo(x + s, y + s - cut);
      g.lineTo(x + s - cut, y + s);
      g.lineTo(x + cut, y + s);
      g.lineTo(x, y + s - cut);
      g.lineTo(x, y + cut);
      g.closePath();
      g.fill();
      // reflet cristallin diagonal discret
      g.fillStyle = "rgba(110,140,235,0.07)";
      g.beginPath();
      g.moveTo(x + s * 0.1, y + s * 0.62);
      g.lineTo(x + s * 0.62, y + s * 0.1);
      g.lineTo(x + s * 0.8, y + s * 0.1);
      g.lineTo(x + s * 0.1, y + s * 0.82);
      g.closePath();
      g.fill();
      // doigts fins
      g.strokeStyle = "rgba(170,190,240,0.10)";
      g.lineWidth = 0.6;
      g.beginPath();
      for (let k = 3; k < s; k += 3.2) {
        g.moveTo(x + 1, y + k);
        g.lineTo(x + s - 1, y + k);
      }
      g.stroke();
      // barres collectrices (dans le sens de la corde)
      g.strokeStyle = "rgba(205,216,250,0.5)";
      g.lineWidth = 1.2;
      g.beginPath();
      for (const bx of [0.36, 0.64]) {
        g.moveTo(x + s * bx, y + 1);
        g.lineTo(x + s * bx, y + s - 1);
      }
      g.stroke();
    }
  }
  return { tex: toTexture(c, { repeat: [1, 1], aniso: 8 }), w, h };
}

/** Film blanc de revêtement, avec la couture de nervure au bord gauche du motif (1 motif = 1 entraxe de nervures). */
export function makeFilm() {
  const S = 256;
  const { c, g } = makeCanvas(S, S);
  const img = g.createImageData(S, S);
  const N = makeNoise(71);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const m = N.fbm(x / 70, y / 50, 3);
      const f = N.n2(x * 0.5, y * 0.5);
      const v = 224 + (m - 0.5) * 12 + (f - 0.5) * 6;
      img.data[i] = v + 2;
      img.data[i + 1] = v;
      img.data[i + 2] = v - 5;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // couture de nervure (se raccorde d'un motif à l'autre)
  const grd = g.createLinearGradient(0, 0, 14, 0);
  grd.addColorStop(0, "rgba(120,116,104,0.5)");
  grd.addColorStop(1, "rgba(120,116,104,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 14, S);
  const grd2 = g.createLinearGradient(S, 0, S - 8, 0);
  grd2.addColorStop(0, "rgba(120,116,104,0.35)");
  grd2.addColorStop(1, "rgba(120,116,104,0)");
  g.fillStyle = grd2;
  g.fillRect(S - 8, 0, 8, S);
  // charnière de gouverne (ligne continue dans le sens de l'envergure, à 78 % de la corde)
  g.fillStyle = "rgba(110,106,96,0.55)";
  g.fillRect(0, S * 0.785, S, 2);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(0, S * 0.785 + 2, S, 1.5);
  return toTexture(c, { repeat: [1, 1], aniso: 8 });
}

/** Sergé 2×2 de fibre de carbone (tuile de 16 fils). */
export function makeWeave() {
  const S = 256;
  const tows = 16;
  const t = S / tows;
  const { c, g } = makeCanvas(S, S);
  g.fillStyle = "#101114";
  g.fillRect(0, 0, S, S);
  const r = rng(81);
  for (let j = 0; j < tows; j++) {
    for (let i = 0; i < tows; i++) {
      const warpOver = (i + j) % 4 < 2;
      const x = i * t;
      const y = j * t;
      const grad = warpOver ? g.createLinearGradient(x, y, x + t, y) : g.createLinearGradient(x, y, x, y + t);
      const k = r() * 10;
      grad.addColorStop(0, `rgb(${22 + k},${23 + k},${27 + k})`);
      grad.addColorStop(0.5, `rgb(${70 + k * 2},${72 + k * 2},${80 + k * 2})`);
      grad.addColorStop(1, `rgb(${20 + k},${21 + k},${25 + k})`);
      g.fillStyle = grad;
      g.fillRect(x + 0.6, y + 0.6, t - 1.2, t - 1.2);
      // fibres
      g.strokeStyle = "rgba(255,255,255,0.05)";
      g.lineWidth = 0.5;
      g.beginPath();
      for (let f = 1; f < t; f += 2.2) {
        if (warpOver) {
          g.moveTo(x + f, y);
          g.lineTo(x + f, y + t);
        } else {
          g.moveTo(x, y + f);
          g.lineTo(x + t, y + f);
        }
      }
      g.stroke();
    }
  }
  return toTexture(c, { repeat: [1, 1], aniso: 8 });
}

/** Feutre sombre (patins du berceau) : grain fin, très mat. */
export function makeFelt() {
  const S = 128;
  const { c, g } = makeCanvas(S, S);
  const img = g.createImageData(S, S);
  const rand = rng(91);
  for (let i = 0; i < S * S; i++) {
    const v = 36 + rand() * 18;
    img.data[i * 4] = v + 4;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v - 3;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return toTexture(c, { repeat: [4, 4], aniso: 2 });
}

/** Bruit de rugosité « laiton brossé » : stries fines dans le sens x (carte de rugosité, valeur = rugosité). */
export function makeBrushed(base = 0.3, spread = 0.16) {
  const W = 256;
  const H = 256;
  const { c, g } = makeCanvas(W, H);
  const img = g.createImageData(W, H);
  const N = makeNoise(101);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const v = clamp01(mix(base - spread, base + spread, N.n2(x / 90, y * 1.7) * 0.6 + N.n2(x / 30, y * 3.1) * 0.4));
      const b = v * 255;
      img.data[i] = b;
      img.data[i + 1] = b;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return toTexture(c, { srgb: false, repeat: [1, 1], aniso: 4 });
}

/** Laiton brossé anisotrope (rugosité striée). Renvoie le matériau et sa texture (à disposer avec le reste). */
export function makeBrass() {
  const brushed = makeBrushed(0.3, 0.14);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  brushed.repeat.set(8, 8);
  const brass = new THREE.MeshPhysicalMaterial({
    color: "#d6b868",
    metalness: 1,
    roughness: 1,
    roughnessMap: brushed,
    anisotropy: 0.55,
    envMapIntensity: 1.5,
  });
  return { brass, brushed };
}
