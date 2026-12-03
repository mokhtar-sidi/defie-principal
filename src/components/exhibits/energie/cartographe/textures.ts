/** Textures procédurales du « Cartographe » : peau d'extrados cellulée, intrados, objectif, carte en courbes de niveau. */
import { clamp01, makeCanvas, makeNoise, mix, rng, toTexture } from "../shared/tex";
import { HALF, PLAN, chordAt, zLE } from "./wing";

/* ───────────── extrados : film blanc + deux nappes de cellules + trappe centrale ───────────── */

const A0 = 0.172; // début des nappes (hors de la bosse)
const A1 = 0.672;
const CF = 0.066; // début des cellules (fraction de corde)
const CB = 0.81; // fin des cellules
const CH = 0.835; // charnière de gouverne
const SWEEP_DEG = 29.2;

function rr(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, r: number) {
  g.beginPath();
  g.moveTo(x0 + r, y0);
  g.lineTo(x1 - r, y0);
  g.arcTo(x1, y0, x1, y0 + r, r);
  g.lineTo(x1, y1 - r);
  g.arcTo(x1, y1, x1 - r, y1, r);
  g.lineTo(x0 + r, y1);
  g.arcTo(x0, y1, x0, y1 - r, r);
  g.lineTo(x0, y0 + r);
  g.arcTo(x0, y0, x0 + r, y0, r);
  g.closePath();
}

function drawTop(g: CanvasRenderingContext2D, W: number, H: number, color: boolean) {
  const px = (x: number) => ((x - PLAN.x0) / (PLAN.x1 - PLAN.x0)) * W;
  const py = (z: number) => ((PLAN.z1 - z) / (PLAN.z1 - PLAN.z0)) * H;
  const k = W / 2048;
  const r = rng(404);
  const C = color
    ? { film: "#e5e7eb", tape: "#d2d5db", seam: "#aeb3be", gap: "#a9afbd", hinge: "#9a9faa", hatch: "#a3a8b2", dot: "#8b909b", text: "#7b808c" }
    : { film: "#707070", tape: "#6c6c6c", seam: "#383838", gap: "#1c1c1c", hinge: "#2c2c2c", hatch: "#484848", dot: "#303030", text: "#505050" };
  g.fillStyle = C.film;
  g.fillRect(0, 0, W, H);

  // bande de bord d'attaque
  const band = (c0: number, c1: number, fill: string, edge: string) => {
    const M = 80;
    g.beginPath();
    for (let i = 0; i <= M; i++) {
      const x = -HALF + (2 * HALF * i) / M;
      const a = Math.abs(x);
      g.lineTo(px(x), py(zLE(a) - c0 * chordAt(a)));
    }
    for (let i = M; i >= 0; i--) {
      const x = -HALF + (2 * HALF * i) / M;
      const a = Math.abs(x);
      g.lineTo(px(x), py(zLE(a) - c1 * chordAt(a)));
    }
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.beginPath();
    for (let i = 0; i <= M; i++) {
      const x = -HALF + (2 * HALF * i) / M;
      const a = Math.abs(x);
      g.lineTo(px(x), py(zLE(a) - c1 * chordAt(a)));
    }
    g.strokeStyle = edge;
    g.lineWidth = 1.4 * k;
    g.stroke();
  };
  band(-0.02, 0.055, C.tape, C.seam);

  const pitch = 29.4 * k;
  const gap = 2.3 * k;
  const patch = (sg: 1 | -1) => {
    const pts: [number, number][] = [];
    const M = 24;
    for (let i = 0; i <= M; i++) {
      const a = A0 + ((A1 - A0) * i) / M;
      pts.push([px(sg * a), py(zLE(a) - CF * chordAt(a))]);
    }
    for (let i = M; i >= 0; i--) {
      const a = A0 + ((A1 - A0) * i) / M;
      pts.push([px(sg * a), py(zLE(a) - CB * chordAt(a))]);
    }
    const path = () => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    };
    const ox = pts[0][0];
    const oy = pts[0][1];
    const ang = sg * ((SWEEP_DEG * Math.PI) / 180);
    const c0 = Math.cos(ang);
    const s0 = Math.sin(ang);
    let minU = 1e9;
    let maxU = -1e9;
    let minV = 1e9;
    let maxV = -1e9;
    for (const [x, y] of pts) {
      const dx = x - ox;
      const dy = y - oy;
      const u = dx * c0 + dy * s0;
      const v = -dx * s0 + dy * c0;
      minU = Math.min(minU, u);
      maxU = Math.max(maxU, u);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    g.save();
    path();
    g.clip();
    g.fillStyle = C.gap;
    g.fillRect(0, 0, W, H);
    g.translate(ox, oy);
    g.rotate(ang);
    const i0 = Math.floor(minU / pitch) - 1;
    const i1 = Math.ceil(maxU / pitch) + 1;
    const j0 = Math.floor(minV / pitch) - 1;
    const j1 = Math.ceil(maxV / pitch) + 1;
    const s = pitch - gap;
    const cut = s * 0.13;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = i * pitch + gap / 2;
        const y = j * pitch + gap / 2;
        const v = r();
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
        if (color) {
          const t = v * 20;
          g.fillStyle = `rgb(${10 + t * 0.35},${19 + t * 0.8},${66 + t * 1.8})`;
          g.fill();
          g.fillStyle = "rgba(120,150,240,0.07)";
          g.beginPath();
          g.moveTo(x + s * 0.1, y + s * 0.6);
          g.lineTo(x + s * 0.6, y + s * 0.1);
          g.lineTo(x + s * 0.8, y + s * 0.1);
          g.lineTo(x + s * 0.1, y + s * 0.8);
          g.closePath();
          g.fill();
          g.strokeStyle = "rgba(200,212,250,0.42)";
          g.lineWidth = 1.1 * k;
          g.beginPath();
          for (const bx of [0.34, 0.66]) {
            g.moveTo(x + s * bx, y + 1);
            g.lineTo(x + s * bx, y + s - 1);
          }
          g.stroke();
        } else {
          g.fillStyle = "#cfcfcf";
          g.fill();
        }
      }
    }
    // liseré de film autour de la nappe (masque les cellules rognées)
    g.setTransform(1, 0, 0, 1, 0, 0);
    path();
    g.lineJoin = "round";
    g.lineWidth = 17 * k;
    g.strokeStyle = C.film;
    g.stroke();
    g.restore();
    path();
    g.strokeStyle = C.seam;
    g.lineWidth = 1.5 * k;
    g.stroke();
  };
  patch(1);
  patch(-1);

  // charnière des gouvernes d'élevon
  for (const sg of [1, -1] as const) {
    const line = () => {
      g.beginPath();
      for (let i = 0; i <= 20; i++) {
        const a = A0 + ((A1 + 0.02 - A0) * i) / 20;
        g.lineTo(px(sg * a), py(zLE(a) - CH * chordAt(a)));
      }
    };
    line();
    g.strokeStyle = C.hinge;
    g.lineWidth = 2.4 * k;
    g.stroke();
    g.save();
    g.translate(0, 2.6 * k);
    line();
    g.strokeStyle = color ? "rgba(255,255,255,0.75)" : "#7a7a7a";
    g.lineWidth = 1.3 * k;
    g.stroke();
    g.restore();
    for (const a of [A0, A1 + 0.02]) {
      g.beginPath();
      g.moveTo(px(sg * a), py(zLE(a) - CH * chordAt(a)));
      g.lineTo(px(sg * a), py(zLE(a) - 1.0 * chordAt(a)));
      g.strokeStyle = C.hinge;
      g.lineWidth = 1.6 * k;
      g.stroke();
    }
  }
  // ligne de fuite
  g.beginPath();
  for (let i = 0; i <= 80; i++) {
    const x = -HALF + (2 * HALF * i) / 80;
    const a = Math.abs(x);
    g.lineTo(px(x), py(zLE(a) - 0.985 * chordAt(a)));
  }
  g.strokeStyle = C.seam;
  g.lineWidth = 1.2 * k;
  g.stroke();

  // trappe d'équipement centrale (vis, liseré)
  const hx0 = px(-0.082);
  const hx1 = px(0.082);
  const hy0 = py(0.118);
  const hy1 = py(-0.112);
  rr(g, hx0, hy0, hx1, hy1, 26 * k);
  g.strokeStyle = C.hatch;
  g.lineWidth = 2 * k;
  g.stroke();
  rr(g, hx0 + 9 * k, hy0 + 9 * k, hx1 - 9 * k, hy1 - 9 * k, 20 * k);
  g.strokeStyle = color ? "rgba(255,255,255,0.8)" : "#8a8a8a";
  g.lineWidth = 1.2 * k;
  g.stroke();
  g.fillStyle = C.dot;
  const dotsAlong = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (24 * k)));
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.arc(mix(x0, x1, i / n), mix(y0, y1, i / n), 1.7 * k, 0, Math.PI * 2);
      g.fill();
    }
  };
  const ins = 20 * k;
  dotsAlong(hx0 + ins, hy0 + ins, hx1 - ins, hy0 + ins);
  dotsAlong(hx0 + ins, hy1 - ins, hx1 - ins, hy1 - ins);
  dotsAlong(hx0 + ins, hy0 + ins, hx0 + ins, hy1 - ins);
  dotsAlong(hx1 - ins, hy0 + ins, hx1 - ins, hy1 - ins);
  g.save();
  g.fillStyle = C.text;
  g.font = `600 ${21 * k}px ui-monospace, "DM Mono", monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.translate(px(0), py(-0.056));
  g.fillText("CARTO · 42", 0, 0);
  g.font = `500 ${11 * k}px ui-monospace, "DM Mono", monospace`;
  g.fillText("MODÈLE IMAGINÉ", 0, 22 * k);
  g.restore();
}

export function makeTopSkin() {
  const W = 2048;
  const H = Math.round((W * (PLAN.z1 - PLAN.z0)) / (PLAN.x1 - PLAN.x0));
  const col = makeCanvas(W, H);
  drawTop(col.g, W, H, true);
  const bump = makeCanvas(W / 2, Math.round(H / 2));
  drawTop(bump.g, W / 2, Math.round(H / 2), false);
  return { map: toTexture(col.c, { aniso: 8 }), bump: toTexture(bump.c, { srgb: false, aniso: 4 }) };
}

export function makeUnderSkin() {
  const W = 1024;
  const H = Math.round((W * (PLAN.z1 - PLAN.z0)) / (PLAN.x1 - PLAN.x0));
  const { c, g } = makeCanvas(W, H);
  const px = (x: number) => ((x - PLAN.x0) / (PLAN.x1 - PLAN.x0)) * W;
  const py = (z: number) => ((PLAN.z1 - z) / (PLAN.z1 - PLAN.z0)) * H;
  g.fillStyle = "#d9dce1";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(160,166,178,0.55)";
  g.lineWidth = 1;
  for (let x = -0.65; x <= 0.651; x += 0.1) {
    const a = Math.abs(x);
    g.beginPath();
    g.moveTo(px(x), py(zLE(a) - 0.04 * chordAt(a)));
    g.lineTo(px(x), py(zLE(a) - 0.97 * chordAt(a)));
    g.stroke();
  }
  for (const f of [0.3, 0.6, CH]) {
    g.beginPath();
    for (let i = 0; i <= 80; i++) {
      const x = -HALF + (2 * HALF * i) / 80;
      const a = Math.abs(x);
      g.lineTo(px(x), py(zLE(a) - f * chordAt(a)));
    }
    g.strokeStyle = f === CH ? "rgba(130,136,148,0.85)" : "rgba(160,166,178,0.4)";
    g.lineWidth = f === CH ? 1.6 : 1;
    g.stroke();
  }
  // inscription (lue d'en bas : retournée)
  g.save();
  g.translate(px(0.34), py(zLE(0.34) - 0.5 * chordAt(0.34)));
  g.rotate(-Math.atan(0.5));
  g.scale(-1, 1);
  g.fillStyle = "#7d828e";
  g.font = '600 15px ui-monospace, "DM Mono", monospace';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("CARTOGRAPHE · 2042 · MODÈLE IMAGINÉ", 0, 0);
  g.restore();
  return toTexture(c, { aniso: 4 });
}

/* ───────────── objectif de caméra ───────────── */

export function makeLensTex() {
  const S = 256;
  const { c, g } = makeCanvas(S, S);
  const h = S / 2;
  const rg = g.createRadialGradient(h, h, 0, h, h, h);
  rg.addColorStop(0, "#03040b");
  rg.addColorStop(0.3, "#0a1026");
  rg.addColorStop(0.5, "#1d1340");
  rg.addColorStop(0.64, "#07242a");
  rg.addColorStop(0.78, "#2c1848");
  rg.addColorStop(0.92, "#0c0c14");
  rg.addColorStop(1, "#050507");
  g.fillStyle = rg;
  g.fillRect(0, 0, S, S);
  for (const [rad, a] of [
    [0.26, 0.4],
    [0.42, 0.3],
    [0.58, 0.28],
    [0.74, 0.34],
    [0.9, 0.22],
  ]) {
    g.strokeStyle = `rgba(150,170,255,${a * 0.55})`;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(h, h, rad * h, 0, Math.PI * 2);
    g.stroke();
  }
  // reflet de caisson lumineux (en haut à gauche) et petit point chaud
  const refl = g.createLinearGradient(h * 0.3, h * 0.2, h * 0.9, h * 0.8);
  refl.addColorStop(0, "rgba(255,255,255,0.0)");
  refl.addColorStop(0.35, "rgba(235,242,255,0.55)");
  refl.addColorStop(1, "rgba(255,255,255,0)");
  g.save();
  g.translate(h * 0.62, h * 0.55);
  g.rotate(-0.7);
  g.fillStyle = refl;
  g.beginPath();
  g.ellipse(0, 0, h * 0.42, h * 0.1, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "rgba(255,244,220,0.8)";
  g.beginPath();
  g.arc(h * 1.28, h * 1.3, 3.2, 0, Math.PI * 2);
  g.fill();
  return toTexture(c, { aniso: 4 });
}

/* ───────────── carte : courbes de niveau, côte, zone inondée, pistes de sable ───────────── */

export const MAP_R = 0.6;

export function makeMap() {
  const S = 1024;
  const hs = 512;
  const N = makeNoise(321);
  // relief calculé en demi-résolution puis rééchantillonné (les courbes sont lisses)
  const lo = new Float32Array(hs * hs);
  const th = 0.62;
  const ct = Math.cos(th);
  const st = Math.sin(th);
  for (let y = 0; y < hs; y++) {
    for (let x = 0; x < hs; x++) {
      const u = x / hs;
      const v = y / hs;
      const ru = u * ct - v * st;
      const rv = u * st + v * ct;
      let h = 0.8 * N.fbm(u * 3.0 + 1.7, v * 3.0 + 5.3, 5);
      h += 0.42 * N.fbm(ru * 2.1 + 7.1, rv * 7.4 + 2.2, 3);
      h += 0.5 * (1 - v) * 0.6 + 0.34 * (1 - u);
      const bx = (u - 0.66) / 0.25;
      const by = (v - 0.64) / 0.19;
      h -= 0.62 * Math.exp(-(bx * bx + by * by));
      lo[y * hs + x] = h;
    }
  }
  const H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const fy = Math.min(hs - 1.001, (y / (S - 1)) * (hs - 1));
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let x = 0; x < S; x++) {
      const fx = Math.min(hs - 1.001, (x / (S - 1)) * (hs - 1));
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const a = lo[y0 * hs + x0];
      const b = lo[y0 * hs + x0 + 1];
      const c2 = lo[(y0 + 1) * hs + x0];
      const d = lo[(y0 + 1) * hs + x0 + 1];
      H[y * S + x] = mix(mix(a, b, tx), mix(c2, d, tx), ty);
    }
  }
  const samples: number[] = [];
  for (let i = 0; i < H.length; i += 23) samples.push(H[i]);
  samples.sort((a, b) => a - b);
  const q = (p: number) => samples[Math.floor(p * (samples.length - 1))];
  const L = q(0.27);
  const D = (q(0.98) - q(0.02)) / 22;

  const colC = makeCanvas(S, S);
  const alC = makeCanvas(S, S);
  const ci = colC.g.createImageData(S, S);
  const ai = alC.g.createImageData(S, S);
  const cx = S / 2;
  const R = S / 2;
  const LAND: [number, number, number] = [232, 220, 190];
  const WATER: [number, number, number] = [104, 132, 152];
  const COAST: [number, number, number] = [255, 241, 214];
  const IDX: [number, number, number] = [246, 234, 208];
  const DEPTH: [number, number, number] = [166, 194, 210];
  let wx = 0;
  let wy = 0;
  let wn = 0;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const p = i * 4;
      const dx = x - cx;
      const dy = y - cx;
      const rad = Math.hypot(dx, dy) / R;
      const h = H[i];
      let col = LAND;
      let alpha = 0;
      if (rad < 0.94) {
        const gx = (H[i + (x < S - 1 ? 1 : 0)] - H[i - (x > 0 ? 1 : 0)]) / (x > 0 && x < S - 1 ? 2 : 1);
        const gy = (H[i + (y < S - 1 ? S : 0)] - H[i - (y > 0 ? S : 0)]) / (y > 0 && y < S - 1 ? 2 : 1);
        const gr = Math.hypot(gx, gy) + 1e-7;
        const f = (h - L) / D;
        const kk = Math.round(f);
        const dpx = (Math.abs(f - kk) * D) / gr;
        const water = h < L;
        if (water) {
          col = WATER;
          alpha = 0.2;
          if (rad < 0.9) {
            wx += x;
            wy += y;
            wn++;
          }
        }
        if (kk === 0) {
          const cov = clamp01(1.7 + 0.5 - dpx);
          if (cov > 0) {
            col = [mix(col[0], COAST[0], cov), mix(col[1], COAST[1], cov), mix(col[2], COAST[2], cov)];
            alpha = Math.max(alpha, cov);
          }
        } else if (kk > 0) {
          const index = kk % 5 === 0;
          const lw = index ? 2.4 : 1.3;
          let cov = clamp01(lw / 2 + 0.5 - dpx);
          // contour de 2027 : côte d'avant la crue, en tirets
          if (kk === 3) cov *= (x + y) % 20 < 11 ? 1 : 0;
          if (cov > 0) {
            const lc = index ? IDX : LAND;
            col = [mix(col[0], lc[0], cov), mix(col[1], lc[1], cov), mix(col[2], lc[2], cov)];
            alpha = Math.max(alpha, cov * (index ? 0.96 : 0.74));
          }
        } else if (kk < 0 && kk % 2 === 0) {
          const cov = clamp01(0.6 + 0.5 - dpx);
          if (cov > 0) {
            col = [mix(col[0], DEPTH[0], cov), mix(col[1], DEPTH[1], cov), mix(col[2], DEPTH[2], cov)];
            alpha = Math.max(alpha, cov * 0.5);
          }
        }
      }
      ci.data[p] = col[0];
      ci.data[p + 1] = col[1];
      ci.data[p + 2] = col[2];
      ci.data[p + 3] = 255;
      const av = Math.round(alpha * 255);
      ai.data[p] = av;
      ai.data[p + 1] = av;
      ai.data[p + 2] = av;
      ai.data[p + 3] = 255;
    }
  }
  colC.g.putImageData(ci, 0, 0);
  alC.g.putImageData(ai, 0, 0);

  const ov = (rgb: string, a: number, draw: (g: CanvasRenderingContext2D) => void) => {
    colC.g.save();
    colC.g.strokeStyle = rgb;
    colC.g.fillStyle = rgb;
    draw(colC.g);
    colC.g.restore();
    alC.g.save();
    alC.g.strokeStyle = "#fff";
    alC.g.fillStyle = "#fff";
    alC.g.globalAlpha = a;
    draw(alC.g);
    alC.g.restore();
  };
  const IV = "rgb(240,229,201)";
  const BR = "rgb(226,184,106)";
  const SAND = "rgb(214,178,120)";

  // cadran gradué en bordure
  ov(IV, 0.9, (g) => {
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, cx, 0.975 * R, 0, Math.PI * 2);
    g.stroke();
  });
  ov(IV, 0.55, (g) => {
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cx, 0.945 * R, 0, Math.PI * 2);
    g.stroke();
  });
  for (let d = 0; d < 360; d += 2) {
    const major = d % 10 === 0;
    const a = (d * Math.PI) / 180;
    const r1 = 0.945 * R;
    const r2 = (major ? 0.975 : 0.96) * R;
    ov(IV, major ? 0.85 : 0.5, (g) => {
      g.lineWidth = major ? 1.6 : 1;
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * r1, cx - Math.cos(a) * r1);
      g.lineTo(cx + Math.sin(a) * r2, cx - Math.cos(a) * r2);
      g.stroke();
    });
  }
  ov(IV, 0.95, (g) => {
    g.font = '700 22px system-ui, "Helvetica Neue", sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (const [t, d] of [
      ["N", 0],
      ["E", 90],
      ["S", 180],
      ["O", 270],
    ] as [string, number][]) {
      const a = (d * Math.PI) / 180;
      g.fillText(t, cx + Math.sin(a) * 0.905 * R, cx - Math.cos(a) * 0.905 * R);
    }
    g.beginPath();
    g.moveTo(cx - 6, cx - 0.945 * R + 1);
    g.lineTo(cx + 6, cx - 0.945 * R + 1);
    g.lineTo(cx, cx - 0.945 * R + 12);
    g.closePath();
    g.fill();
  });

  // plan de vol en lacet (couloirs de relevé)
  ov(BR, 0.5, (g) => {
    g.save();
    g.beginPath();
    g.arc(cx, cx, 0.86 * R, 0, Math.PI * 2);
    g.clip();
    g.translate(cx, cx);
    g.rotate(-0.36);
    g.lineWidth = 1.2;
    g.lineJoin = "round";
    const step = 27;
    const x0 = -0.62 * R;
    const x1 = 0.7 * R;
    g.beginPath();
    let y = -0.5 * R;
    let dir = 1;
    g.moveTo(x0, y);
    for (let n = 0; n < 24; n++) {
      g.lineTo(dir > 0 ? x1 : x0, y);
      y += step;
      g.lineTo(dir > 0 ? x1 : x0, y);
      dir = -dir;
    }
    g.stroke();
    g.restore();
  });
  ov(BR, 0.85, (g) => {
    g.save();
    g.beginPath();
    g.arc(cx, cx, 0.86 * R, 0, Math.PI * 2);
    g.clip();
    g.translate(cx, cx);
    g.rotate(-0.36);
    const step = 27;
    for (let n = 0; n < 24; n += 1) {
      for (const xx of [-0.62 * R, 0.7 * R]) {
        g.beginPath();
        g.arc(xx, -0.5 * R + n * step, 2.1, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  });

  // pistes de sable (pointillés)
  const walk = rng(77);
  const track = (sx: number, sy: number, ang: number, len: number, wob: number) => {
    const pts: [number, number][] = [[sx, sy]];
    let x = sx;
    let y = sy;
    let a = ang;
    for (let i = 0; i < len; i++) {
      a += (walk() - 0.5) * wob;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      pts.push([x, y]);
    }
    return pts;
  };
  const tracks = [
    track(0.12 * S, 0.42 * S, 0.22, 46, 0.55),
    track(0.2 * S, 0.7 * S, -0.35, 38, 0.5),
    track(0.46 * S, 0.12 * S, 1.3, 34, 0.5),
    track(0.5 * S, 0.5 * S, 0.1, 30, 0.6),
  ];
  for (const pts of tracks) {
    ov(SAND, 0.9, (g) => {
      g.save();
      g.beginPath();
      g.arc(cx, cx, 0.9 * R, 0, Math.PI * 2);
      g.clip();
      g.lineCap = "round";
      g.lineJoin = "round";
      g.lineWidth = 3.1;
      g.setLineDash([0.1, 7]);
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      g.restore();
    });
  }

  // hameaux (sur la terre ferme)
  const hamlets: [number, number][] = [
    [0.64, 0.3],
    [0.3, 0.3],
    [0.36, 0.72],
    [0.78, 0.4],
  ];
  const vr = rng(5);
  for (const [u, v] of hamlets) {
    const x = Math.round(u * (S - 1));
    const y = Math.round(v * (S - 1));
    if (H[y * S + x] < L + D * 1.5 || Math.hypot(x - cx, y - cx) > 0.8 * R) continue;
    for (let n = 0; n < 8; n++) {
      const bx = x + (vr() - 0.5) * 46;
      const by = y + (vr() - 0.5) * 34;
      const w = 5 + vr() * 5;
      ov(IV, 0.95, (g) => {
        g.lineWidth = 1.3;
        if (n % 3 === 0) g.fillRect(bx, by, w, w * 0.8);
        else g.strokeRect(bx, by, w, w * 0.8);
      });
    }
  }

  // repère de position (l'axe de la tige traverse le centre)
  ov(IV, 0.9, (g) => {
    g.lineWidth = 1.4;
    for (const rr0 of [17, 29]) {
      g.beginPath();
      g.arc(cx, cx, rr0, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    for (const [dxx, dyy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      g.moveTo(cx + dxx * 20, cx + dyy * 20);
      g.lineTo(cx + dxx * 46, cx + dyy * 46);
    }
    g.stroke();
  });

  // légendes
  const label = (txt: string, x: number, y: number, size: number, rgb: string, a: number, rot = 0, spacing = 6) => {
    ov(rgb, a, (g) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.font = `600 ${size}px system-ui, "Helvetica Neue", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      (g as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`;
      g.fillText(txt, 0, 0);
      g.restore();
    });
  };
  if (wn > 0) label("ZONE INONDÉE", wx / wn, wy / wn, 20, "rgb(190,212,226)", 0.7, 0.18, 7);
  label("LEVÉ 2042 · SCÉNARIO IMAGINÉ", cx, cx + 0.795 * R, 13, IV, 0.7, 0, 3);
  // échelle graphique
  ov(IV, 0.9, (g) => {
    const x0 = cx - 0.5 * R;
    const y0 = cx + 0.66 * R;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x0 + 130, y0);
    for (let t = 0; t <= 130; t += 26) {
      g.moveTo(x0 + t, y0 - 6);
      g.lineTo(x0 + t, y0 + 1);
    }
    g.stroke();
    g.font = '600 13px system-ui, "Helvetica Neue", sans-serif';
    g.textAlign = "left";
    g.fillText("0", x0 - 3, y0 + 16);
    g.fillText("500 m", x0 + 100, y0 + 16);
  });

  const map = toTexture(colC.c, { aniso: 8 });
  const alpha = toTexture(alC.c, { srgb: false, aniso: 8 });
  return { map, alpha };
}

