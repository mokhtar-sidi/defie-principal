"use client";

/**
 * Relief, textures et surfaces du diorama de l'oued en crue (maquette de 60 cm).
 * Repère : X = travers de l'oued (berges à gauche/droite), Z = sens du courant (l'avant du diorama est +Z), Y vers le haut.
 * Le socle occupe y ∈ [0, SLAB] ; le relief s'élève au-dessus de SLAB ; l'eau est un plan à SLAB + WL.
 * Les textures sont peintes pixel par pixel depuis la même fonction de hauteur que la géométrie (terrainH).
 */
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, clamp01, hexRgb, makeNoise, mixn, mixRgb, mulberry32, normalTex, pixelTex, smoothstep, bumpTex } from "./kit";

export const HX = 0.3; // demi-largeur du bloc de terrain
export const HZ = 0.19; // demi-profondeur
export const SLAB = 0.02; // épaisseur du socle
export const WL = 0.03; // niveau de l'eau au-dessus du dessus du socle
export const NX = 56; // mailles du relief en X
export const NZ = 32; // mailles du relief en Z

const nz = makeNoise(101, 64);
const nz2 = makeNoise(202, 64);

/** Plateforme plane sous le dispensaire (cercle + raccord doux). */
export const PAD = { x: -0.205, z: -0.035, r: 0.052, blend: 0.04, y: 0.046 };

export function padFactor(x: number, z: number) {
  return 1 - smoothstep(PAD.r, PAD.r + PAD.blend, Math.hypot(x - PAD.x, z - PAD.z));
}

/** Axe et demi-largeur du lit de l'oued à l'abscisse Z (léger méandre). */
export function channel(z: number) {
  return {
    c: 0.012 + 0.032 * Math.sin(((z + 0.07) / 0.5) * Math.PI * 2),
    w: 0.108 + 0.012 * Math.sin(((z - 0.02) / 0.3) * Math.PI * 2 + 0.8),
  };
}

/** Hauteur du relief au-dessus du socle : lit sablonneux, talus doux, berges bombées. */
export function terrainH(x: number, z: number): number {
  const { c, w } = channel(z);
  const d = Math.abs(x - c) / w;
  const s = smoothstep(0.62, 1.2, d);
  const bed = 0.007 + 0.004 * nz.fbm(x * 18 + 5, z * 18, 3);
  const outward = smoothstep(1.2, 3.4, d);
  const bank = 0.04 + 0.011 * outward + 0.009 * (nz.fbm(x * 9 + 2, z * 9 + 7, 3) - 0.5);
  return mixn(mixn(bed, bank, s), PAD.y, padFactor(x, z));
}

export const groundY = (x: number, z: number) => SLAB + terrainH(x, z);

/* ───────────────────────── géométries ───────────────────────── */

/** Dessus du relief : grille régulière, UV planaires (u = x, v = −z) pour plaquer la texture peinte. */
export function buildTerrain(nx = NX, nzz = NZ): THREE.BufferGeometry {
  const pos = new Float32Array((nx + 1) * (nzz + 1) * 3);
  const uv = new Float32Array((nx + 1) * (nzz + 1) * 2);
  for (let j = 0; j <= nzz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = -HX + (2 * HX * i) / nx;
      const z = -HZ + (2 * HZ * j) / nzz;
      const k = j * (nx + 1) + i;
      pos[k * 3] = x;
      pos[k * 3 + 1] = SLAB + terrainH(x, z);
      pos[k * 3 + 2] = z;
      uv[k * 2] = (x + HX) / (2 * HX);
      uv[k * 2 + 1] = (HZ - z) / (2 * HZ);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < nzz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + (nx + 1);
      const c = a + 1;
      const d = b + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Flancs du bloc de terrain (coupe stratifiée) : 4 bandes du relief jusqu'au socle. */
export function buildSkirts(nx = NX, nzz = NZ): THREE.BufferGeometry {
  const P: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  const strip = (pts: [number, number][], out: [number, number], uLen: number) => {
    const base = P.length / 3;
    pts.forEach(([x, z], k) => {
      const top = SLAB + terrainH(x, z);
      P.push(x, top, z, x, SLAB, z);
      const u = (k / (pts.length - 1)) * uLen;
      U.push(u, (top - SLAB) / 0.07, u, 0);
    });
    for (let k = 0; k < pts.length - 1; k++) {
      const t0 = base + k * 2;
      const b0 = t0 + 1;
      const t1 = t0 + 2;
      const b1 = t0 + 3;
      // orientation du triangle (b0, b1, t0) comparée à la direction sortante du flanc
      const ax = P[b1 * 3] - P[b0 * 3];
      const ay = P[b1 * 3 + 1] - P[b0 * 3 + 1];
      const az = P[b1 * 3 + 2] - P[b0 * 3 + 2];
      const bx = P[t0 * 3] - P[b0 * 3];
      const by = P[t0 * 3 + 1] - P[b0 * 3 + 1];
      const bz = P[t0 * 3 + 2] - P[b0 * 3 + 2];
      const nxv = ay * bz - az * by;
      const nzv = ax * by - ay * bx;
      if (nxv * out[0] + nzv * out[1] >= 0) I.push(b0, b1, t0, b1, t1, t0);
      else I.push(b0, t0, b1, b1, t0, t1);
    }
  };
  const row = (z: number) => Array.from({ length: nx + 1 }, (_, i): [number, number] => [-HX + (2 * HX * i) / nx, z]);
  const col = (x: number) => Array.from({ length: nzz + 1 }, (_, j): [number, number] => [x, -HZ + (2 * HZ * j) / nzz]);
  strip(row(HZ), [0, 1], 1);
  strip(row(-HZ), [0, -1], 1);
  strip(col(HX), [1, 0], 0.63);
  strip(col(-HX), [-1, 0], 0.63);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** Surface de l'eau : ruban plat qui suit le méandre (UV planaires identiques au relief), le rivage naît de l'intersection avec le relief. */
export function buildWaterSurface(rows = 32): THREE.BufferGeometry {
  const P: number[] = [];
  const U: number[] = [];
  const I: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const z = -HZ + (2 * HZ * j) / rows;
    const { c, w } = channel(z);
    for (const x of [c - w * 1.32, c + w * 1.32]) {
      P.push(x, SLAB + WL, z);
      U.push((x + HX) / (2 * HX), (HZ - z) / (2 * HZ));
    }
  }
  for (let j = 0; j < rows; j++) {
    const a = j * 2;
    // face visible depuis le dessus (normale +Y)
    I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** Coupe de l'eau sur les faces avant et arrière du bloc : bande translucide du lit à la surface (couleur RGBA par sommet). */
export function buildWaterFaces(): THREE.BufferGeometry {
  const P: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const deep = hexRgb("#456372");
  const shallow = hexRgb("#8a998f");
  for (const zf of [HZ, -HZ]) {
    const { c, w } = channel(zf);
    const n = 40;
    const start = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const x = c - w * 1.25 + (2 * w * 1.25 * i) / n;
      const h = terrainH(x, zf);
      const depth = WL - h;
      P.push(x, SLAB + Math.min(h, WL), zf, x, SLAB + WL, zf);
      const col = mixRgb(shallow, deep, smoothstep(0, 1, clamp01(depth / 0.02)));
      const r = col[0] / 255;
      const g = col[1] / 255;
      const b = col[2] / 255;
      C.push(r, g, b, depth > 0 ? 0.78 : 0, r * 1.1, g * 1.1, b * 1.08, depth > 0 ? 0.42 : 0);
    }
    for (let i = 0; i < n; i++) {
      const b0 = start + i * 2;
      const t0 = b0 + 1;
      const b1 = b0 + 2;
      const t1 = b0 + 3;
      if (zf > 0) I.push(b0, b1, t0, b1, t1, t0);
      else I.push(b0, t0, b1, b1, t0, t1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** Rocher : icosphère lissée, déformée par du bruit, couleurs de sommets (grès gris-brun) ; base à y = 0, rayon ≈ 1. */
export function rockGeometry(seed: number, detail = 2): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-4);
  const n = makeNoise(seed, 64);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const dark = new THREE.Color("#3d3833");
  const light = new THREE.Color("#72695e");
  const warm = new THREE.Color("#5e4b3a");
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const lump = n.fbm(x * 1.5 + y * 0.8 + 3, z * 1.5 - y * 1.1 + 5, 3);
    const chip = n.fbm(x * 4 + 11, z * 4 + y * 3, 2);
    const r = 1 + 0.42 * (lump - 0.5) + 0.12 * (chip - 0.5);
    p.setXYZ(i, x * r, y * r * 0.74, z * r);
    tmp.copy(dark).lerp(light, smoothstep(0.25, 0.75, lump));
    tmp.lerp(warm, 0.35 * smoothstep(0.4, 0.8, chip));
    const k = 0.88 + 0.24 * chip;
    col[i * 3] = tmp.r * k;
    col[i * 3 + 1] = tmp.g * k;
    col[i * 3 + 2] = tmp.b * k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox!.min.y, 0);
  return g;
}

/* ───────────────────────── textures ───────────────────────── */

const W2 = 2 * HX;
const Z2 = 2 * HZ;

/** Sable peint depuis le relief : dunes, ondulations du vent, sable mouillé près de l'eau, lit sombre immergé, terre battue autour du dispensaire. */
export function terrainTexture(): THREE.CanvasTexture | null {
  const sandLight = hexRgb("#cfae7c");
  const sandMid = hexRgb("#bb9262");
  const sandDark = hexRgb("#9a7248");
  const wet = hexRgb("#6e5a40");
  const mud = hexRgb("#5d5444");
  const mudBlue = hexRgb("#485452");
  const packed = hexRgb("#a98458");
  return pixelTex(704, 448, (u, v) => {
    const x = -HX + u * W2;
    const z = HZ - v * Z2;
    const h = terrainH(x, z);
    const dune = nz.fbm(u * 6, v * 4, 3);
    const grain = nz2.fbm(u * 64, v * 40, 3);
    let c = mixRgb(sandMid, sandLight, smoothstep(0.3, 0.75, dune));
    c = mixRgb(c, sandDark, smoothstep(0.55, 0.85, grain) * 0.4);
    const rip = 0.5 + 0.5 * Math.sin(x * 120 + dune * 9 + z * 26);
    const k = 1 - 0.05 * rip * smoothstep(WL + 0.004, WL + 0.02, h);
    c = mixRgb(c, packed, padFactor(x, z) * 0.55);
    const wetT = smoothstep(WL + 0.01, WL - 0.002, h);
    c = mixRgb(c, wet, wetT * 0.78);
    const sub = smoothstep(WL - 0.002, WL - 0.013, h);
    c = mixRgb(c, mixRgb(mud, mudBlue, smoothstep(0.004, 0.022, WL - h)), sub);
    const fleck = nz2.n(u * 220, v * 140) > 0.86 ? 0.82 : 1;
    return [c[0] * k * fleck, c[1] * k * fleck, c[2] * k * fleck, 255];
  });
}

/** Relief fin du sable (grain + ondulations) pour le bumpMap du terrain. */
export function sandBump(): THREE.CanvasTexture | null {
  return bumpTex(
    512,
    320,
    (u, v) => {
      const x = -HX + u * W2;
      const z = HZ - v * Z2;
      const dune = nz.fbm(u * 6, v * 4, 3);
      const rip = 0.5 + 0.5 * Math.sin(x * 120 + dune * 9 + z * 26);
      return 0.5 * nz2.fbm(u * 120, v * 75, 3) + 0.22 * rip + 0.28 * nz.fbm(u * 24, v * 15, 2);
    },
    { repeat: false },
  );
}

/** Carte couleur + opacité de l'eau : bleu-gris profond, sableux et clair près des rives, écume au rivage. */
export function waterMapTexture(): THREE.CanvasTexture | null {
  const deep = hexRgb("#3a5868");
  const shallow = hexRgb("#7c8b88");
  const foam = hexRgb("#eef0ea");
  const rnd = makeNoise(303, 64);
  return pixelTex(
    512,
    320,
    (u, v) => {
      const x = -HX + u * W2;
      const z = HZ - v * Z2;
      const depth = WL - terrainH(x, z);
      if (depth <= 0) return [140, 150, 150, 0];
      const t = clamp01(depth / 0.02);
      const streak = rnd.fbm(x * 38, z * 5 + 3, 3); // filets étirés dans le sens du courant
      let c = mixRgb(shallow, deep, smoothstep(0, 1, t) ** 0.85);
      c = mixRgb(c, [92, 112, 122], (streak - 0.5) * 0.5 + 0.12);
      let a = mixn(0.42, 0.93, smoothstep(0, 0.7, t));
      const f = (1 - clamp01(depth / 0.0022)) * smoothstep(0.3, 0.85, rnd.fbm(x * 90, z * 90, 2) + 0.15);
      c = mixRgb(c, foam, f * 0.8);
      a = mixn(a, 0.9, f);
      return [c[0], c[1], c[2], a * 255];
    },
    { repeat: false },
  );
}

/** Bruit fractal qui se raccorde : la fréquence de base (entier) est aussi la période, donc la tuile se répète sans couture. */
function makeTileNoise(seed: number) {
  const r = mulberry32(seed);
  const size = 64;
  const g = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number, fx: number, fy: number, octaves = 4, gain = 0.5) => {
    let amp = 1;
    let sum = 0;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      const px = fx * 2 ** o;
      const py = fy * 2 ** o;
      const x = u * px;
      const y = v * py;
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = sm(x - xi);
      const yf = sm(y - yi);
      const x0 = ((xi % px) + px) % px;
      const x1 = (x0 + 1) % px;
      const y0 = ((yi % py) + py) % py;
      const y1 = (y0 + 1) % py;
      const a = g[(y0 % size) * size + (x0 % size)];
      const b = g[(y0 % size) * size + (x1 % size)];
      const c = g[(y1 % size) * size + (x0 % size)];
      const d = g[(y1 % size) * size + (x1 % size)];
      sum += amp * (a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf);
      norm += amp;
      amp *= gain;
    }
    return sum / norm;
  };
}

/** Normales de l'eau : rides longues orientées dans le sens du courant ; la tuile se raccorde (on anime l'offset en v). */
export function waterNormal(): THREE.CanvasTexture | null {
  const n1 = makeTileNoise(404);
  const n2 = makeTileNoise(405);
  return normalTex(
    256,
    256,
    (u, v) => 0.6 * n1(u, v, 8, 2, 4) + 0.4 * n2(u, v, 16, 4, 3),
    2.4,
  );
}

/** Coupe de terrain : strates horizontales de sables et d'argiles. */
export function strataTexture(): THREE.CanvasTexture | null {
  const rnd = mulberry32(55);
  const cols = ["#d8bd91", "#c7a273", "#bd9768", "#d1b080", "#a98458", "#c4a070", "#9a7a53"];
  return canvasTex(
    512,
    256,
    (g, W, H) => {
      let y = 0;
      let k = 0;
      while (y < H) {
        const h = 10 + rnd() * 26;
        g.fillStyle = cols[k % cols.length];
        g.fillRect(0, y, W, h + 1);
        // lisière ondulée entre deux strates
        g.fillStyle = "rgba(60,42,22,0.16)";
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * 0.045 + k) * 2.2);
        g.lineTo(W, y + 2.2);
        g.lineTo(0, y + 2.2);
        g.fill();
        y += h;
        k++;
      }
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = rnd() < 0.5 ? "rgba(70,50,28,0.18)" : "rgba(255,240,210,0.16)";
        g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 1.4);
      }
    },
    { repeat: true },
  );
}

/** Crépi de pisé / enduit sablé écaillé (murs du dispensaire), avec plaques d'enduit tombé plus claires. */
export function plasterTexture(seed = 7): THREE.CanvasTexture | null {
  const n = makeNoise(seed, 64);
  const base = hexRgb("#d9be92");
  const light = hexRgb("#ead6ad");
  const dark = hexRgb("#b99a6c");
  return pixelTex(
    384,
    384,
    (u, v) => {
      const a = n.fbm(u * 8, v * 8, 4);
      const g = n.fbm(u * 64, v * 64, 2);
      let c = mixRgb(base, light, smoothstep(0.35, 0.7, a));
      c = mixRgb(c, dark, smoothstep(0.55, 0.85, g) * 0.28);
      // écailles d'enduit tombé : zones plus claires aux bords plus sombres
      const patch = n.fbm(u * 6 + 11, v * 6 + 3, 3);
      const edge = smoothstep(0.62, 0.64, patch) - smoothstep(0.66, 0.7, patch);
      c = mixRgb(c, mixRgb(light, [236, 224, 196], 0.6), smoothstep(0.64, 0.7, patch) * 0.55);
      c = mixRgb(c, dark, edge * 0.5);
      // salissures du bas des murs
      c = mixRgb(c, dark, smoothstep(0.35, 0.0, v) * 0.22);
      return [c[0], c[1], c[2], 255];
    },
    { repeat: true },
  );
}

/** Porte vert patiné à petits carreaux (motif du récit), peinture écaillée. */
export function doorTexture(): THREE.CanvasTexture | null {
  const n = makeNoise(88, 64);
  const g1 = hexRgb("#6a9a86");
  const g2 = hexRgb("#4e7e6b");
  const chip = hexRgb("#b9b79a");
  return canvasTex(256, 512, (g, W, H) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const v = y / H;
        const a = n.fbm(u * 8, v * 16, 4);
        let c = mixRgb(g2, g1, smoothstep(0.3, 0.7, a));
        c = mixRgb(c, chip, smoothstep(0.7, 0.78, n.fbm(u * 14 + 3, v * 24 + 1, 3)) * 0.55);
        const i = (y * W + x) * 4;
        img.data[i] = c[0];
        img.data[i + 1] = c[1];
        img.data[i + 2] = c[2];
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    // vitrage : 2 colonnes × 3 rangées de carreaux sombres
    const gx = 30;
    const gy = 40;
    const gw = W - 60;
    const gh = H * 0.62;
    const cw = (gw - 14) / 2;
    const ch2 = (gh - 28) / 3;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const x = gx + c * (cw + 14);
        const y = gy + r * (ch2 + 14);
        const grd = g.createLinearGradient(x, y, x + cw, y + ch2);
        grd.addColorStop(0, "#2c4650");
        grd.addColorStop(0.55, "#16262d");
        grd.addColorStop(1, "#3b5560");
        g.fillStyle = grd;
        g.fillRect(x, y, cw, ch2);
        g.fillStyle = "rgba(255,244,214,0.16)";
        g.beginPath();
        g.moveTo(x, y + ch2 * 0.55);
        g.lineTo(x + cw * 0.5, y);
        g.lineTo(x + cw * 0.78, y);
        g.lineTo(x, y + ch2 * 0.85);
        g.fill();
      }
    }
    // panneau bas
    g.strokeStyle = "rgba(30,60,48,0.55)";
    g.lineWidth = 5;
    g.strokeRect(34, H * 0.74, W - 68, H * 0.2);
    g.strokeStyle = "rgba(220,235,225,0.18)";
    g.lineWidth = 2;
    g.strokeRect(38, H * 0.74 + 4, W - 76, H * 0.2 - 8);
  });
}

/** Fenêtre à croisillons (même vert patiné que la porte). */
export function windowTexture(): THREE.CanvasTexture | null {
  const n = makeNoise(99, 64);
  const g1 = hexRgb("#66967f");
  const g2 = hexRgb("#4b7a68");
  return canvasTex(192, 192, (g, W, H) => {
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = mixRgb(g2, g1, smoothstep(0.3, 0.7, n.fbm((x / W) * 8, (y / H) * 8, 4)));
        const i = (y * W + x) * 4;
        img.data[i] = c[0];
        img.data[i + 1] = c[1];
        img.data[i + 2] = c[2];
        img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const m = 21;
    const bar = 8;
    const cw = (W - 2 * m - bar) / 2;
    const rows = 3;
    const rh = (H - 2 * m - bar * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        const x = m + c * (cw + bar);
        const y = m + r * (rh + bar);
        const grd = g.createLinearGradient(x, y, x + cw, y + rh);
        grd.addColorStop(0, "#30505a");
        grd.addColorStop(0.5, "#1a2c33");
        grd.addColorStop(1, "#40606a");
        g.fillStyle = grd;
        g.fillRect(x, y, cw, rh);
        g.fillStyle = "rgba(255,244,214,0.2)";
        g.fillRect(x + 3, y + 3, cw * 0.4, 3);
      }
    }
  });
}

/** Panneau solaire : cellules indigo quadrillées d'argent, cadre clair. */
export function solarTexture(): THREE.CanvasTexture | null {
  return canvasTex(256, 160, (g, W, H) => {
    g.fillStyle = "#cfd2cf";
    g.fillRect(0, 0, W, H);
    const m = 8;
    const cols = 6;
    const rows = 4;
    const cw = (W - 2 * m) / cols;
    const rh = (H - 2 * m) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = m + c * cw + 1.5;
        const y = m + r * rh + 1.5;
        const grd = g.createLinearGradient(x, y, x + cw, y + rh);
        grd.addColorStop(0, "#26306a");
        grd.addColorStop(1, "#141a44");
        g.fillStyle = grd;
        g.fillRect(x, y, cw - 3, rh - 3);
        g.strokeStyle = "rgba(190,200,230,0.5)";
        g.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
          g.beginPath();
          g.moveTo(x + ((cw - 3) * k) / 4, y);
          g.lineTo(x + ((cw - 3) * k) / 4, y + rh - 3);
          g.stroke();
        }
      }
    }
  });
}

/** Écume : anneau irrégulier et dentelé, transparent au centre (autour des rochers dans le courant). */
export function foamTexture(): THREE.CanvasTexture | null {
  const n = makeNoise(77, 64);
  return pixelTex(
    128,
    128,
    (u, v) => {
      const r = Math.hypot(u - 0.5, v - 0.5) * 2;
      const wob = (n.fbm(u * 8, v * 8, 3) - 0.5) * 0.5;
      const ring = smoothstep(0.35 + wob, 0.6 + wob, r) * (1 - smoothstep(0.78 + wob, 0.98, r));
      const lace = smoothstep(0.35, 0.7, n.fbm(u * 24, v * 24, 3));
      return [240, 244, 238, 255 * clamp01(ring * (0.45 + 0.55 * lace))];
    },
    { repeat: false },
  );
}

/** Touffe d'herbe sèche (cartes croisées, alpha découpé). */
export function tuftTexture(): THREE.CanvasTexture | null {
  const rnd = mulberry32(12);
  return canvasTex(128, 128, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const x0 = W * (0.2 + 0.6 * rnd());
      const lean = (rnd() - 0.5) * 60;
      const hgt = H * (0.45 + 0.5 * rnd());
      g.strokeStyle = rnd() < 0.5 ? "#b6a066" : rnd() < 0.5 ? "#8e8a52" : "#cdb77a";
      g.lineWidth = 1.2 + rnd() * 1.4;
      g.beginPath();
      g.moveTo(x0, H);
      g.quadraticCurveTo(x0 + lean * 0.3, H - hgt * 0.6, x0 + lean, H - hgt);
      g.stroke();
    }
  });
}

/** Tache d'ombre douce (ombre de contact peinte) : brun très sombre à alpha dégradé. */
export function blobTexture(): THREE.CanvasTexture | null {
  return canvasTex(128, 128, (g, W, H) => {
    const grd = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    grd.addColorStop(0, "rgba(20,12,4,0.8)");
    grd.addColorStop(0.5, "rgba(20,12,4,0.42)");
    grd.addColorStop(1, "rgba(20,12,4,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
  });
}
