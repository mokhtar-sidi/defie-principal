/**
 * Textures procédurales de la maquette de la centrale (sable, cellules PV, enduit, porte patinée,
 * palmes, écorce, grillage, bois). CanvasTexture, côté client uniquement.
 */
import { clamp01, makeCanvas, makeNoise, mix, rgb, rng, smooth, toTexture } from "../shared/tex";
import { TAU } from "../shared/geo";
import {
  ARRAY,
  ARRAY_LEN,
  ARRAY_XC,
  BUILD,
  FENCE,
  MOD,
  PALMS,
  TABLE_HALF_Z,
  TRACK,
  TRANSFO,
  TRAY,
} from "./layout";

/* ─────────────────────────── sable ─────────────────────────── */

interface Rect {
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  s: number; // portée (m)
  a: number; // intensité 0..1
}

function boxDist(x: number, z: number, r: Rect) {
  const dx = Math.max(Math.abs(x - r.cx) - r.hx, 0);
  const dz = Math.max(Math.abs(z - r.cz) - r.hz, 0);
  return Math.hypot(dx, dz);
}

/** Distance à la polyligne de la piste et abscisse latérale signée du segment le plus proche. */
function trackField(x: number, z: number) {
  let best = 1e9;
  let lat = 0;
  for (let i = 0; i < TRACK.length - 1; i++) {
    const [ax, az] = TRACK[i];
    const [bx, bz] = TRACK[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const l2 = vx * vx + vz * vz;
    let t = ((x - ax) * vx + (z - az) * vz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + vx * t;
    const pz = az + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) {
      best = d;
      lat = ((x - ax) * vz - (z - az) * vx) / Math.sqrt(l2);
    }
  }
  return { d: best, lat };
}

export function makeSand() {
  const cw = 1200;
  const ch = 800;
  const { c: cMap, g: gMap } = makeCanvas(cw, ch);
  const { c: cBump, g: gBump } = makeCanvas(cw, ch);
  const imgM = gMap.createImageData(cw, ch);
  const imgB = gBump.createImageData(cw, ch);
  const N = makeNoise(21);
  const rand = rng(77);

  // ombres de contact « cuites » sous les tables, le bâtiment, la clôture…
  const rects: Rect[] = [];
  for (let r = 0; r < ARRAY.rows; r++) {
    rects.push({ cx: ARRAY_XC, cz: ARRAY.z0 + r * ARRAY.pitchZ, hx: ARRAY_LEN / 2 + 0.003, hz: TABLE_HALF_Z - 0.001, s: 0.0085, a: 0.5 });
  }
  rects.push({ cx: BUILD.x, cz: BUILD.z, hx: BUILD.w / 2 + 0.001, hz: BUILD.d / 2 + 0.001, s: 0.0075, a: 0.62 });
  rects.push({ cx: TRANSFO.x, cz: TRANSFO.z, hx: TRANSFO.w / 2, hz: TRANSFO.d / 2, s: 0.0055, a: 0.5 }); // transformateur
  const dots: [number, number, number][] = PALMS.map((p) => [p.x, p.z, 0.008]);
  // cour gravillonnée autour du transformateur et le long de la façade
  const gravel: Rect[] = [
    { cx: TRANSFO.x, cz: TRANSFO.z, hx: TRANSFO.w / 2 + 0.012, hz: TRANSFO.d / 2 + 0.011, s: 1, a: 1 },
    { cx: BUILD.x - 0.004, cz: BUILD.z + BUILD.d / 2 + 0.016, hx: BUILD.w / 2 - 0.006, hz: 0.01, s: 1, a: 1 },
  ];

  const ca = Math.cos(0.42);
  const sa = Math.sin(0.42);
  const sandA = rgb("#d2b68f");
  const sandB = rgb("#e3cba8");
  const sandC = rgb("#b48d63");
  const trackC = rgb("#d6c4a6");

  for (let py = 0; py < ch; py++) {
    const z = ((py + 0.5) / ch) * TRAY.d - TRAY.d / 2;
    for (let px = 0; px < cw; px++) {
      const x = ((px + 0.5) / cw) * TRAY.w - TRAY.w / 2;
      const i = (py * cw + px) * 4;

      // piste compactée
      const tf = trackField(x, z);
      const tm = 1 - smooth(0.0135, 0.0215, tf.d);
      const rut = tm * Math.exp(-Math.pow((Math.abs(tf.lat) - 0.0072) / 0.0021, 2));

      // gravier
      let gm = 0;
      for (let k = 0; k < gravel.length; k++) {
        const gd = boxDist(x, z, gravel[k]);
        gm = Math.max(gm, 1 - smooth(0.0008, 0.0042 + 0.0035 * N.n2(px * 0.08, py * 0.08), gd));
      }

      // grandes variations
      const big = N.fbm(x * 5 + 3, z * 5 + 7, 3);
      const patch = smooth(0.36, 0.64, N.fbm(x * 10 + 9, z * 10 - 3, 2));
      const wob = (N.fbm(x * 38, z * 38, 2) - 0.5) * 2.2;
      const drift = N.fbm(x * 6 + 1, z * 6 + 2, 2) * 7;
      const ph = ((x * ca + z * sa) / 0.0074) * TAU + wob * 3 + drift;
      const hr = 0.5 + 0.5 * Math.sin(ph + 0.65 * Math.sin(ph));
      const amp = patch * (1 - tm * 0.92);

      // grain fin
      const g1 = N.n2(px * 0.45, py * 0.45);
      const g2 = rand();
      const grain = (g1 - 0.5) * 0.1 + (g2 - 0.5) * 0.07;

      const stone = N.n2(px * 0.34 + 50, py * 0.34 + 20);
      let h = 0.28 * big + 0.5 * amp * hr * (1 - gm) + grain * 0.9 - rut * 0.5 - tm * 0.04 + gm * (0.2 + 0.45 * stone);

      // ombres de contact
      let ao = 0;
      for (let k = 0; k < rects.length; k++) {
        const r = rects[k];
        if (Math.abs(x - r.cx) > r.hx + r.s * 3 || Math.abs(z - r.cz) > r.hz + r.s * 3) continue;
        const d = boxDist(x, z, r) / r.s;
        ao = Math.max(ao, r.a * Math.exp(-d * d));
      }
      for (let k = 0; k < dots.length; k++) {
        const dd = Math.hypot(x - dots[k][0], z - dots[k][1]) / dots[k][2];
        if (dd < 3) ao = Math.max(ao, 0.5 * Math.exp(-dd * dd));
      }
      // clôture : fine ligne d'ombre au pied
      const fd = Math.min(
        Math.abs(x - FENCE.x0),
        Math.abs(x - FENCE.x1),
      );
      const fz = Math.min(Math.abs(z - FENCE.z0), Math.abs(z - FENCE.z1));
      const inX = x > FENCE.x0 - 0.01 && x < FENCE.x1 + 0.01;
      const inZ = z > FENCE.z0 - 0.01 && z < FENCE.z1 + 0.01;
      const fe = Math.min(inZ ? fd : 1, inX ? fz : 1);
      ao = Math.max(ao, 0.3 * Math.exp(-Math.pow(fe / 0.0028, 2)));

      // couleur
      const t1 = clamp01(big * 0.9 + hr * amp * 0.3 - 0.05);
      let r = mix(sandA[0], sandB[0], t1);
      let g = mix(sandA[1], sandB[1], t1);
      let b = mix(sandA[2], sandB[2], t1);
      const shade = 1 - amp * (1 - hr) * 0.2;
      r *= shade;
      g *= shade;
      b *= shade;
      // creux plus sombres et plus saturés
      const trough = amp * (1 - hr) * 0.35;
      r = mix(r, sandC[0], trough);
      g = mix(g, sandC[1], trough);
      b = mix(b, sandC[2], trough);
      // piste
      r = mix(r, trackC[0], tm * 0.6);
      g = mix(g, trackC[1], tm * 0.6);
      b = mix(b, trackC[2], tm * 0.6);
      const rutK = 1 - 0.2 * rut;
      r *= rutK;
      g *= rutK;
      b *= rutK;
      // grains rares
      if (g2 > 0.9965) {
        r *= 0.5;
        g *= 0.47;
        b *= 0.45;
      } else if (g2 < 0.003) {
        r += 22;
        g += 20;
        b += 16;
      }
      if (gm > 0) {
        const st = 0.74 + 0.5 * stone + (g2 - 0.5) * 0.2;
        r = mix(r, 168 * st, gm * 0.8);
        g = mix(g, 156 * st, gm * 0.8);
        b = mix(b, 138 * st, gm * 0.8);
      }
      const grainShade = 1 + grain * 0.7;
      const k = (1 - ao * 0.82) * grainShade;
      imgM.data[i] = r * k;
      imgM.data[i + 1] = g * k;
      imgM.data[i + 2] = b * k;
      imgM.data[i + 3] = 255;

      h = clamp01(h);
      const hv = h * 255;
      imgB.data[i] = hv;
      imgB.data[i + 1] = hv;
      imgB.data[i + 2] = hv;
      imgB.data[i + 3] = 255;
    }
  }
  gMap.putImageData(imgM, 0, 0);
  gBump.putImageData(imgB, 0, 0);
  return { map: toTexture(cMap, { aniso: 8 }), bump: toTexture(cBump, { srgb: false, aniso: 8 }) };
}

/* ─────────────────────── cellules photovoltaïques ─────────────────────── */

/** Module PV bleu nuit (6 × 10 cellules, barres collectrices, cadre aluminium). Aspect = MOD.w / MOD.l. */
export function makePV() {
  const cw = 360;
  const ch = Math.round((cw * MOD.l) / MOD.w);
  const { c, g } = makeCanvas(cw, ch);
  const r = rng(5);
  // cadre
  g.fillStyle = "#8a8f9a";
  g.fillRect(0, 0, cw, ch);
  const f = 12;
  g.fillStyle = "#b4b9c4";
  g.fillRect(0, 0, cw, 2);
  g.fillRect(0, 0, 2, ch);
  g.fillStyle = "#666b76";
  g.fillRect(0, ch - 2, cw, 2);
  g.fillRect(cw - 2, 0, 2, ch);
  // verre + fond de module
  g.fillStyle = "#4b5688";
  g.fillRect(f, f, cw - 2 * f, ch - 2 * f);
  const cols = 6;
  const rows = 10;
  const inW = cw - 2 * f - 8;
  const inH = ch - 2 * f - 8;
  const cwid = inW / cols;
  const chei = inH / rows;
  const gap = 2.6;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = f + 4 + i * cwid + gap / 2;
      const y = f + 4 + j * chei + gap / 2;
      const w = cwid - gap;
      const h = chei - gap;
      const v = r() * 0.1;
      const grad = g.createLinearGradient(x, y, x + w, y + h);
      const top = 22 + v * 90;
      grad.addColorStop(0, `rgb(${12 + v * 30},${26 + v * 50},${top + 62})`);
      grad.addColorStop(1, `rgb(${8 + v * 20},${16 + v * 36},${top + 30})`);
      g.fillStyle = grad;
      g.fillRect(x, y, w, h);
      // facettes cristallines
      for (let k = 0; k < 7; k++) {
        const px = x + r() * w;
        const py = y + r() * h;
        const s = 6 + r() * 14;
        g.fillStyle = r() > 0.5 ? "rgba(70,95,170,0.07)" : "rgba(2,6,22,0.12)";
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + s * (r() - 0.3), py + s * r());
        g.lineTo(px - s * r(), py + s * (r() * 0.8));
        g.closePath();
        g.fill();
      }
      // doigts de collecte (très fins)
      g.strokeStyle = "rgba(150,170,225,0.09)";
      g.lineWidth = 0.6;
      g.beginPath();
      for (let yy = y + 4; yy < y + h; yy += 4.4) {
        g.moveTo(x, yy);
        g.lineTo(x + w, yy);
      }
      g.stroke();
      // barres collectrices
      g.strokeStyle = "rgba(190,204,246,0.5)";
      g.lineWidth = 1.5;
      g.beginPath();
      for (let b = 1; b <= 3; b++) {
        const bx = x + (w * b) / 4;
        g.moveTo(bx, y + 1);
        g.lineTo(bx, y + h - 1);
      }
      g.stroke();
      // coins légèrement coupés (cellule mono)
      g.fillStyle = "#4b5688";
      const cut = 5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + cut, y);
      g.lineTo(x, y + cut);
      g.fill();
      g.beginPath();
      g.moveTo(x + w, y);
      g.lineTo(x + w - cut, y);
      g.lineTo(x + w, y + cut);
      g.fill();
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x + cut, y + h);
      g.lineTo(x, y + h - cut);
      g.fill();
      g.beginPath();
      g.moveTo(x + w, y + h);
      g.lineTo(x + w - cut, y + h);
      g.lineTo(x + w, y + h - cut);
      g.fill();
    }
  }
  // voile de poussière saharienne en bas de module
  const dust = g.createLinearGradient(0, ch - f, 0, ch * 0.72);
  dust.addColorStop(0, "rgba(206,178,132,0.28)");
  dust.addColorStop(1, "rgba(206,178,132,0)");
  g.fillStyle = dust;
  g.fillRect(f, ch * 0.72, cw - 2 * f, ch * 0.28 - f);
  // liseré intérieur du cadre
  g.strokeStyle = "rgba(20,24,36,0.55)";
  g.lineWidth = 2;
  g.strokeRect(f - 1, f - 1, cw - 2 * f + 2, ch - 2 * f + 2);
  return toTexture(c, { aniso: 8 });
}

/* ─────────────────────────── enduit / peinture ─────────────────────────── */

/** Enduit sable écaillé (tuile de 7,5 cm). v = 0 au bas du mur → bande d'humidité en pied de mur. */
export function makeStucco() {
  const S = 512;
  const { c, g } = makeCanvas(S, S);
  const img = g.createImageData(S, S);
  const N = makeNoise(33);
  const base = rgb("#d4b78f");
  const pale = rgb("#dccdb6");
  const brick = rgb("#a58a6c");
  for (let y = 0; y < S; y++) {
    const v = 1 - y / S; // 0 en bas
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const i = (y * S + x) * 4;
      const m1 = N.fbm(u * 6, v * 6, 4);
      const fine = N.n2(x * 0.7, y * 0.7);
      let r = mix(base[0], base[0] * 1.06, m1) + (fine - 0.5) * 16;
      let gg = mix(base[1], base[1] * 1.05, m1) + (fine - 0.5) * 15;
      let b = mix(base[2], base[2] * 1.03, m1) + (fine - 0.5) * 14;
      // écailles
      const e = N.fbm(u * 3.2 + 4, v * 3.2 + 9, 5);
      if (e > 0.585) {
        const edge = smooth(0.585, 0.6, e) - smooth(0.6, 0.625, e) * 0.0;
        const inner = smooth(0.66, 0.675, e);
        const under = [mix(pale[0], brick[0], inner), mix(pale[1], brick[1], inner), mix(pale[2], brick[2], inner)];
        r = mix(r, under[0], edge);
        gg = mix(gg, under[1], edge);
        b = mix(b, under[2], edge);
        // liseré d'ombre au bord de l'écaille
        const rim = Math.exp(-Math.pow((e - 0.585) / 0.008, 2));
        r *= 1 - 0.28 * rim;
        gg *= 1 - 0.28 * rim;
        b *= 1 - 0.28 * rim;
      }
      // humidité en pied de mur
      const damp = (1 - smooth(0.0, 0.1, v)) * (0.55 + 0.45 * N.fbm(u * 14, v * 4, 3));
      r *= 1 - 0.22 * damp;
      gg *= 1 - 0.26 * damp;
      b *= 1 - 0.3 * damp;
      // traînées sous l'acrotère
      const streak = smooth(0.78, 0.98, v) * (N.n2(u * 90, 3.3) > 0.55 ? 0.2 : 0.05);
      r *= 1 - streak;
      gg *= 1 - streak;
      b *= 1 - streak;
      img.data[i] = r;
      img.data[i + 1] = gg;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // fissures
  const rr = rng(9);
  g.strokeStyle = "rgba(70,48,30,0.55)";
  g.lineWidth = 1;
  for (let k = 0; k < 7; k++) {
    let x = rr() * S;
    let y = rr() * S * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    const n = 14 + Math.floor(rr() * 18);
    for (let j = 0; j < n; j++) {
      x += (rr() - 0.5) * 12;
      y += 3 + rr() * 8;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return toTexture(c, { repeat: [1, 1], aniso: 8 });
}

/** Béton / toiture : gris chaud granuleux (tuile 6 cm). */
export function makeConcrete() {
  const S = 256;
  const { c, g } = makeCanvas(S, S);
  const img = g.createImageData(S, S);
  const N = makeNoise(41);
  const rand = rng(3);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const m = N.fbm(x / 40, y / 40, 4);
      const f = (rand() - 0.5) * 18 + (N.n2(x * 0.6, y * 0.6) - 0.5) * 20;
      const v = 150 + (m - 0.5) * 40 + f;
      img.data[i] = v + 8;
      img.data[i + 1] = v + 2;
      img.data[i + 2] = v - 10;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return toTexture(c, { repeat: [1, 1] });
}

/** Menuiserie vert patiné à vitrage à croisillons. cols × rows vitrages dans la zone vitrée [gy0, gy1] (0..1 du haut). */
export function makeSash(opts: { w: number; h: number; cols: number; rows: number; gy0: number; gy1: number; seam?: boolean; seed?: number }) {
  const { w, h, cols, rows, gy0, gy1 } = opts;
  const { c, g } = makeCanvas(w, h);
  const r = rng(opts.seed ?? 17);
  const N = makeNoise(opts.seed ?? 17);
  // peinture vert patiné
  const base = rgb("#37584c");
  const light = rgb("#7aa08f");
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const m = N.fbm(x / 60, y / 60, 4);
      const wear = smooth(0.58, 0.8, N.fbm(x / 18 + 5, y / 22 + 2, 3));
      const t = clamp01(m * 0.8 + wear * 0.7);
      img.data[i] = mix(base[0], light[0], t * 0.65) + (r() - 0.5) * 8;
      img.data[i + 1] = mix(base[1], light[1], t * 0.65) + (r() - 0.5) * 8;
      img.data[i + 2] = mix(base[2], light[2], t * 0.65) + (r() - 0.5) * 8;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // écailles de peinture : amorce grise et rouille
  for (let k = 0; k < 90; k++) {
    const x = r() * w;
    const y = r() * h;
    const s = 1.5 + r() * 4.5;
    g.fillStyle = r() > 0.45 ? "rgba(172,166,150,0.75)" : "rgba(120,78,52,0.7)";
    g.beginPath();
    g.ellipse(x, y, s, s * (0.5 + r() * 0.7), r() * 3, 0, TAU);
    g.fill();
  }
  // zone vitrée
  const m = Math.round(w * 0.075);
  const bar = Math.max(4, Math.round(w * 0.028));
  const y0 = Math.round(gy0 * h);
  const y1 = Math.round(gy1 * h);
  const paneW = (w - 2 * m - bar * (cols - 1)) / cols;
  const paneH = (y1 - y0 - bar * (rows - 1)) / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = m + i * (paneW + bar);
      const y = y0 + j * (paneH + bar);
      const grad = g.createLinearGradient(x, y, x + paneW * 0.6, y + paneH);
      grad.addColorStop(0, "#26343a");
      grad.addColorStop(0.45, "#0f171b");
      grad.addColorStop(1, "#070b0e");
      g.fillStyle = grad;
      g.fillRect(x, y, paneW, paneH);
      // reflet diagonal
      g.fillStyle = "rgba(170,196,210,0.14)";
      g.beginPath();
      g.moveTo(x, y + paneH * 0.45);
      g.lineTo(x + paneW * 0.55, y);
      g.lineTo(x + paneW * 0.85, y);
      g.lineTo(x, y + paneH * 0.78);
      g.closePath();
      g.fill();
      // filet de mastic clair
      g.strokeStyle = "rgba(180,196,186,0.35)";
      g.lineWidth = 1;
      g.strokeRect(x + 0.5, y + 0.5, paneW - 1, paneH - 1);
    }
  }
  // ombre portée des croisillons (relief)
  g.fillStyle = "rgba(0,0,0,0.25)";
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = m + i * (paneW + bar);
    const y = y0 + j * (paneH + bar);
    g.fillRect(x, y, paneW, 2);
    g.fillRect(x, y, 2, paneH);
  }
  // traverses : panneau plein en bas (moulure)
  if (gy1 < 0.98) {
    const py = y1 + bar;
    g.strokeStyle = "rgba(20,38,30,0.8)";
    g.lineWidth = 2;
    g.strokeRect(m + 2, py + 2, w - 2 * m - 4, h - py - m - 2);
    g.strokeStyle = "rgba(170,210,190,0.28)";
    g.lineWidth = 1.5;
    g.strokeRect(m + 5, py + 5, w - 2 * m - 10, h - py - m - 8);
  }
  // joint central de la double porte
  if (opts.seam) {
    g.fillStyle = "rgba(10,22,18,0.9)";
    g.fillRect(w / 2 - 1.5, 0, 3, h);
    g.fillStyle = "rgba(160,205,185,0.35)";
    g.fillRect(w / 2 + 1.5, 0, 1.5, h);
  }
  // coulures de rouille en bas
  const grd = g.createLinearGradient(0, h * 0.82, 0, h);
  grd.addColorStop(0, "rgba(98,64,40,0)");
  grd.addColorStop(1, "rgba(98,64,40,0.35)");
  g.fillStyle = grd;
  g.fillRect(0, h * 0.82, w, h * 0.18);
  return toTexture(c, { aniso: 8 });
}

/* ─────────────────────── végétation, clôture, bois ─────────────────────── */

/** Palme : [couleur, alpha] — folioles pennées le long d'une nervure centrale (alpha test via alphaMap). */
export function makeFrond() {
  const W = 512;
  const H = 128;
  const draw = (g: CanvasRenderingContext2D, alpha: boolean) => {
    const r = rng(12);
    g.fillStyle = alpha ? "#000" : "#58673a";
    g.fillRect(0, 0, W, H);
    const my = H / 2;
    const N = 56;
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < N; k++) {
        const u = 0.035 + (0.955 * k) / N;
        const x = u * W;
        const env = Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.02));
        const L = (H / 2 - 3) * (0.38 + 0.62 * Math.pow(Math.max(0, env), 0.7)) * (0.92 + r() * 0.16);
        const dx = L * (0.72 + 0.12 * r());
        const x1 = x + dx;
        const y1 = my + side * L;
        const cx = x + dx * 0.25;
        const cy = my + side * L * 0.78;
        const wid = (alpha ? 4.2 : 3.4) * (0.75 + 0.5 * (1 - u * 0.45));
        g.lineCap = "round";
        if (alpha) {
          g.strokeStyle = "#fff";
        } else {
          const gr = g.createLinearGradient(x, my, x1, y1);
          const t = 0.35 + 0.4 * r();
          gr.addColorStop(0, `rgb(${52 + t * 20},${64 + t * 22},${36 + t * 10})`);
          gr.addColorStop(1, `rgb(${92 + t * 24},${104 + t * 24},${58 + t * 12})`);
          g.strokeStyle = gr;
        }
        g.lineWidth = wid;
        g.beginPath();
        g.moveTo(x, my);
        g.quadraticCurveTo(cx, cy, x1, y1);
        g.stroke();
      }
    }
    // nervure centrale
    g.strokeStyle = alpha ? "#fff" : "#7a7440";
    g.lineWidth = alpha ? 5 : 3.2;
    g.beginPath();
    g.moveTo(0, my);
    g.lineTo(W * 0.985, my);
    g.stroke();
  };
  const a = makeCanvas(W, H);
  const b = makeCanvas(W, H);
  draw(a.g, false);
  draw(b.g, true);
  return { map: toTexture(a.c, { aniso: 4 }), alpha: toTexture(b.c, { srgb: false, aniso: 4 }) };
}

/** Écorce de palmier-dattier : cicatrices annulaires et losanges. */
export function makeBark() {
  const W = 64;
  const H = 256;
  const { c, g } = makeCanvas(W, H);
  const r = rng(8);
  g.fillStyle = "#7c6850";
  g.fillRect(0, 0, W, H);
  const N = makeNoise(4);
  const img = g.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const n = N.fbm(x / 6, y / 14, 3);
      const k = 0.78 + n * 0.5 + (r() - 0.5) * 0.12;
      img.data[i] *= k;
      img.data[i + 1] *= k;
      img.data[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
  g.lineWidth = 1.6;
  for (let y = 4; y < H; y += 11 + Math.floor(r() * 4)) {
    g.strokeStyle = "rgba(38,26,16,0.55)";
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, y + (r() - 0.5) * 2);
    g.stroke();
    g.strokeStyle = "rgba(190,164,124,0.3)";
    g.beginPath();
    g.moveTo(0, y + 2.5);
    g.lineTo(W, y + 2.5);
    g.stroke();
  }
  g.strokeStyle = "rgba(40,28,18,0.25)";
  g.lineWidth = 1;
  for (let x = -H; x < W + H; x += 10) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + H * 0.5, H);
    g.stroke();
    g.beginPath();
    g.moveTo(x + H * 0.5, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  return toTexture(c, { repeat: [1, 1], aniso: 4 });
}

/** Feuillage d'acacia : olive sourd tacheté de petites feuilles. */
export function makeFoliage() {
  const S = 256;
  const { c, g } = makeCanvas(S, S);
  const r = rng(31);
  g.fillStyle = "#4d5b34";
  g.fillRect(0, 0, S, S);
  for (let k = 0; k < 2600; k++) {
    const x = r() * S;
    const y = r() * S;
    const t = r();
    const col = t < 0.35 ? [66, 79, 44] : t < 0.75 ? [96, 110, 58] : [134, 138, 78];
    g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.55 + r() * 0.4})`;
    g.save();
    g.translate(x, y);
    g.rotate(r() * Math.PI);
    g.fillRect(-1.2, -3.2, 2.4, 6.4);
    g.restore();
  }
  return toTexture(c, { repeat: [2, 2], aniso: 4 });
}

/** Grillage (maille losange) en alpha pour la clôture. */
export function makeChain() {
  const S = 64;
  const mk = (alpha: boolean) => {
    const { c, g } = makeCanvas(S, S);
    g.fillStyle = alpha ? "#000" : "#bfc4cc";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = alpha ? "#fff" : "#c9ced6";
    g.lineWidth = 3.4;
    g.beginPath();
    for (let k = -1; k <= 2; k++) {
      g.moveTo(-4, k * S * 0.5 - 4);
      g.lineTo(S + 4, k * S * 0.5 + S + 4);
      g.moveTo(-4, k * S * 0.5 + S + 4);
      g.lineTo(S + 4, k * S * 0.5 - 4);
    }
    g.stroke();
    return c;
  };
  return { map: toTexture(mk(false), { repeat: [1, 1], aniso: 4 }), alpha: toTexture(mk(true), { srgb: false, repeat: [1, 1], aniso: 4 }) };
}

/** Noyer foncé veiné pour le socle (tuile de 50 cm). */
export function makeWalnut() {
  const S = 512;
  const { c, g } = makeCanvas(S, S);
  const img = g.createImageData(S, S);
  const N = makeNoise(51);
  const dark = rgb("#1f1510");
  const mid = rgb("#4a3022");
  const lightC = rgb("#6a4630");
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const warp = N.fbm(x / 120, y / 60, 3) * 5;
      const band = 0.5 + 0.5 * Math.sin((y / S) * 38 + warp * 2.2 + N.fbm(x / 300, y / 25, 2) * 5);
      const pore = N.n2(x / 1.4, y / 38);
      const t = clamp01(band * 0.7 + pore * 0.25);
      const hi = Math.pow(t, 2.2);
      img.data[i] = mix(mix(dark[0], mid[0], t), lightC[0], hi * 0.5);
      img.data[i + 1] = mix(mix(dark[1], mid[1], t), lightC[1], hi * 0.5);
      img.data[i + 2] = mix(mix(dark[2], mid[2], t), lightC[2], hi * 0.5);
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return toTexture(c, { repeat: [1, 1], aniso: 8 });
}

