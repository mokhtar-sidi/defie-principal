/**
 * Emblèmes gravés dans les cristaux de mémoire : dessin au trait, carré de 64, tracés SVG.
 * Une seule source pour la 3D (gravure dessinée sur un atlas par Path2D) et pour l'interface (SVG).
 */
import type { Embleme } from "@/data/musee";

const c = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`
    : `M${x} ${y}h${w}v${h}h${-w}z`;

/** Double hélice : deux sinusoïdes et leurs barreaux. */
function helice(): string[] {
  const a: string[] = [];
  const b: string[] = [];
  const barreaux: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const y = 8 + i * 2;
    const x = 32 + 12 * Math.sin((i / 24) * Math.PI * 2.5);
    const x2 = 32 - 12 * Math.sin((i / 24) * Math.PI * 2.5);
    a.push(`${i ? "L" : "M"}${x.toFixed(1)} ${y}`);
    b.push(`${i ? "L" : "M"}${x2.toFixed(1)} ${y}`);
    if (i % 3 === 1) barreaux.push(`M${x.toFixed(1)} ${y}L${x2.toFixed(1)} ${y}`);
  }
  return [a.join(""), b.join(""), barreaux.join("")];
}

function soleil(r = 9, n = 8, R1 = 14, R2 = 20): string[] {
  const rayons = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return `M${(32 + R1 * Math.cos(t)).toFixed(1)} ${(32 + R1 * Math.sin(t)).toFixed(1)}L${(32 + R2 * Math.cos(t)).toFixed(1)} ${(32 + R2 * Math.sin(t)).toFixed(1)}`;
  }).join("");
  return [c(32, 32, r), rayons];
}

function onde(): string {
  const p: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const x = 8 + i;
    const t = i / 48;
    const y = 32 - Math.sin(t * Math.PI * (3 + 9 * t)) * 14 * Math.sin(t * Math.PI) ** 0.5;
    p.push(`${i ? "L" : "M"}${x} ${y.toFixed(1)}`);
  }
  return p.join("");
}

export const EMBLEMES_SVG: Record<Embleme, string[]> = {
  adn: helice(),
  seringue: ["M38 14l12 12-22 22-12-12z", "M44 20l6-6M42 8l14 14", "M22 42L10 54", "M32 20l4 4M28 24l4 4M24 28l4 4"],
  flacon: [rect(22, 22, 20, 32, 3), "M26 22v-6h12v6", rect(24, 10, 16, 6, 1), "M22 34h20M22 44h20"],
  pilule: ["M18 46a8 8 0 0 1 0-11l17-17a8 8 0 0 1 11 11l-17 17a8 8 0 0 1-11 0z", "M26 26l11 11"],
  coeur: ["M32 52C14 40 10 30 12 22a10 10 0 0 1 20-2a10 10 0 0 1 20 2c2 8-2 18-20 30z", "M18 30h8l3-6 4 12 3-6h10"],
  cerveau: [
    "M32 14c-4-4-12-3-14 3c-6 0-9 6-6 11c-4 4-2 11 3 12c0 6 7 9 11 6c2 3 6 3 6 0z",
    "M32 14c4-4 12-3 14 3c6 0 9 6 6 11c4 4 2 11-3 12c0 6-7 9-11 6c-2 3-6 3-6 0z",
    "M32 14v32M20 24c4 0 6 3 6 6M44 24c-4 0-6 3-6 6M20 38c3-2 7-1 8 2M44 38c-3-2-7-1-8 2",
  ],
  oeil: ["M8 32c8-12 40-12 48 0c-8 12-40 12-48 0z", c(32, 32, 8), c(32, 32, 3)],
  main: ["M22 54V30l-6-8a3 3 0 0 1 5-3l5 7V12a3 3 0 0 1 6 0v14V9a3 3 0 0 1 6 0v17V12a3 3 0 0 1 6 0v16V17a3 3 0 0 1 6 0v21c0 9-6 16-14 16z", c(29, 9, 1.5), c(35, 6, 1.5), c(41, 9, 1.5)],
  virus: [
    c(32, 32, 12),
    Array.from({ length: 8 }, (_, i) => {
      const t = (i / 8) * Math.PI * 2;
      return `M${(32 + 12 * Math.cos(t)).toFixed(1)} ${(32 + 12 * Math.sin(t)).toFixed(1)}L${(32 + 19 * Math.cos(t)).toFixed(1)} ${(32 + 19 * Math.sin(t)).toFixed(1)}${c(+(32 + 21 * Math.cos(t)).toFixed(1), +(32 + 21 * Math.sin(t)).toFixed(1), 2)}`;
    }).join(""),
    c(28, 29, 2) + c(36, 35, 2),
  ],
  cellule: ["M12 32c0-14 10-20 22-20s18 8 18 20s-8 20-20 20s-20-6-20-20z", c(34, 30, 7), c(34, 30, 2), c(20, 40, 2) + c(44, 44, 1.5) + c(22, 22, 1.5)],
  visage: ["M32 10c-11 0-18 8-18 20c0 12 8 24 18 24s18-12 18-24c0-12-7-20-18-20z", "M24 28h4M36 28h4M32 30v8l-3 2M26 46c4 3 8 3 12 0", "M14 30c-2-10 6-18 18-18"],
  microscope: ["M26 10l8 4-10 20-8-4z", "M30 16l-4 8", "M20 30c-6 6-4 16 6 18h16", "M14 54h36M22 48h22", "M38 40a8 8 0 0 0-8-12"],
  telephone: [rect(20, 8, 24, 48, 5), rect(23, 14, 18, 32, 1), c(32, 51, 2)],
  puce: [rect(18, 18, 28, 28, 2), rect(25, 25, 14, 14), "M24 18v-8M32 18v-8M40 18v-8M24 46v8M32 46v8M40 46v8M18 24h-8M18 32h-8M18 40h-8M46 24h8M46 32h8M46 40h8"],
  nuage: ["M18 44h28a9 9 0 0 0 0-18a13 13 0 0 0-25-3a10 10 0 0 0-3 21z", "M24 52v4M32 52v4M40 52v4"],
  piece: [c(32, 32, 20), c(32, 32, 15), "M28 22v20M34 22v20M26 24h9a4 4 0 0 1 0 8h-9h10a4 4 0 0 1 0 8H26"],
  tablette: [rect(10, 14, 44, 36, 4), rect(14, 18, 36, 28, 1), c(52, 32, 1)],
  lunettes: ["M8 28h48", rect(12, 28, 16, 10, 3), rect(36, 28, 16, 10, 3), "M28 32h8M8 28l-2 10M56 28v-4"],
  antenne: ["M32 30v26M24 56h16M26 56l6-26 6 26", c(32, 26, 3), "M22 16a14 14 0 0 0 0 20M42 16a14 14 0 0 1 0 20M16 10a22 22 0 0 0 0 32M48 10a22 22 0 0 1 0 32"],
  qubit: [c(32, 32, 20), "M12 32c0 6 9 10 20 10s20-4 20-10", "M32 12v40", "M32 32l11-13", c(43, 19, 2.5)],
  cable: [rect(22, 6, 20, 22, 3), rect(26, 14, 12, 5, 2), "M28 28v6h8v-6M32 34v24"],
  serveur: [rect(12, 8, 40, 14, 2), rect(12, 25, 40, 14, 2), rect(12, 42, 40, 14, 2), c(18, 15, 1.5) + c(18, 32, 1.5) + c(18, 49, 1.5), "M28 15h18M28 32h18M28 49h18"],
  fusee: ["M32 6c8 8 10 18 8 32H24c-2-14 0-24 8-32z", c(32, 22, 4), "M24 30l-8 10v6l8-4M40 30l8 10v6l-8-4", "M28 42l-2 12M32 42v14M36 42l2 12"],
  satellite: [rect(26, 26, 12, 12, 1), rect(6, 28, 16, 8), rect(42, 28, 16, 8), "M22 32h4M38 32h4M14 28v8M50 28v8", "M32 26v-8M28 14a6 6 0 0 1 8 0", "M32 38l-4 8h8z"],
  planete: [c(32, 32, 13), "M8 40c-4-6 12-14 24-17s28-4 26 4c-2 5-12 10-26 13s-22 6-24 0z"],
  lune: ["M40 10a22 22 0 1 0 14 34a18 18 0 1 1-14-34z", c(26, 34, 3) + c(34, 44, 2) + c(22, 22, 2)],
  telescope: ["M10 30l34-14 4 10-34 14z", "M44 16l6-2 4 10-6 2", "M26 36l-8 20M30 34l8 22M28 35v21", "M12 31l-2-5"],
  rover: [rect(16, 28, 32, 10, 2), c(18, 46, 5) + c(32, 46, 5) + c(46, 46, 5), "M18 38v3M32 38v3M46 38v3", "M40 28V16h8M44 16v-4", rect(44, 10, 8, 4, 1), "M22 28l-6-10"],
  comete: [c(42, 22, 7), "M37 27L8 56M42 29L20 56M35 22L8 44", "M44 18l3 3"],
  "trou-noir": [c(32, 32, 9), "M6 34c4-6 18-9 26-9s22 3 26 9c-4 6-18 7-26 7s-22-1-26-7z", c(32, 32, 15)],
  onde: [onde(), "M8 50h48M8 14h48"],
  helice: [c(32, 32, 4), "M32 28C28 14 30 8 32 8s4 6 0 20M36 32c14-4 20-2 20 0s-6 4-20 0M28 32C14 36 8 34 8 32s6-4 20 0M32 36c4 14 2 20 0 20s-4-6 0-20"],
  soleil: soleil(),
  reseau: [
    c(12, 20, 3) + c(12, 44, 3) + c(32, 12, 3) + c(32, 32, 3) + c(32, 52, 3) + c(52, 24, 3) + c(52, 40, 3),
    "M15 20l14-8M15 20l14 12M15 20l14 32M15 44l14-32M15 44l14-12M15 44l14 8M35 12l14 12M35 32l14-8M35 32l14 8M35 52l14-12M35 12l14 28M35 52l14-28",
  ],
  pion: [rect(10, 10, 44, 44), "M10 21h44M10 32h44M10 43h44M21 10v44M32 10v44M43 10v44", c(32, 32, 5) + c(21, 21, 4) + c(43, 43, 4)],
  bulle: ["M12 14h40a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H28l-10 10v-10h-6a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z", "M18 24h28M18 32h18"],
  robot: [rect(18, 18, 28, 22, 5), c(26, 29, 3) + c(38, 29, 3), "M32 18v-6", c(32, 10, 2), "M18 29h-4M46 29h4", rect(22, 44, 20, 12, 2), "M26 40v4M38 40v4"],
  proteine: ["M10 48c6-10 12 4 16-6s-6-16 2-20s12 8 18 2s-4-14 6-16", "M14 52c2-2 4-2 6 0M44 14c2 2 4 2 6 0", c(10, 48, 2) + c(54, 8, 2)],
  image: [rect(10, 12, 44, 40, 3), "M14 44l12-14 10 10 6-6 8 10", c(42, 22, 4)],
  eclair: ["M36 6L16 36h14l-4 22 22-32H34z"],
  batterie: [rect(14, 16, 32, 32, 3), "M46 26h4v12h-4", rect(18, 20, 6, 24) + rect(27, 20, 6, 24) + rect(36, 20, 6, 24)],
  eolienne: ["M30 58l2-30 2 30z", c(32, 26, 2.5), "M32 24C30 14 31 6 32 4c2 3 2 12 0 20M34 27c9 4 15 9 16 11c-4 0-12-4-16-9M30 27c-9 4-14 10-15 12c4-1 11-5 15-10"],
  panneau: ["M8 44l10-22h36l-10 22z", "M13 33h36M24 22l-6 22M33 22l-5 22M43 22l-6 22", "M32 44v10M24 54h16"],
  goutte: ["M32 8C24 22 16 30 16 40a16 16 0 0 0 32 0c0-10-8-18-16-32z", "M24 42a8 8 0 0 0 8 8", "M30 32h4M32 30v4"],
  feuille: ["M12 52C12 26 28 12 54 10c0 26-16 42-42 42z", "M12 52L40 24M24 40h10M30 34V24"],
  plasma: ["M8 32a24 12 0 1 0 48 0a24 12 0 1 0-48 0z", "M16 32a16 6 0 1 0 32 0a16 6 0 1 0-32 0z", "M12 20v24M52 20v24M22 18v4M42 18v4M22 42v4M42 42v4"],
  voiture: ["M8 40v-6l6-2 8-10h18l10 10 6 2v6z", c(18, 42, 5) + c(46, 42, 5), "M24 23l-4 9h26l-8-9z", "M54 30v-8h4"],
  train: [rect(16, 8, 32, 40, 8), rect(20, 14, 24, 12, 2), c(24, 38, 2.5) + c(40, 38, 2.5), "M22 48l-6 8M42 48l6 8M18 54h28"],
  avion: ["M32 6c2 0 3 3 3 8v12l20 12v5l-20-6v12l6 5v4l-9-3-9 3v-4l6-5V37L9 43v-5l20-12V14c0-5 1-8 3-8z", rect(40, 8, 14, 6, 0)],
  cadenas: [rect(14, 28, 36, 28, 3), "M20 28v-8a12 12 0 0 1 24 0v8", c(32, 40, 3), "M32 43v6"],
  cle: [c(18, 32, 10), c(18, 32, 4), "M28 32h28M48 32v8M54 32v6"],
  bouclier: ["M32 6l20 8v16c0 14-9 22-20 28C21 52 12 44 12 30V14z", "M24 32l6 6 12-12"],
  vague: ["M6 44c8 0 10-8 18-20c6-10 16-12 22-6c-6-1-10 2-10 8c0 6 6 10 12 8c-2 8-10 10-14 10", "M6 54c6-4 12-4 18 0s12 4 18 0s10-4 16 0"],
  alerte: ["M32 8L6 54h52z", "M32 24v16", c(32, 47, 1.5)],
  empreinte: [
    "M20 50c-4-6-6-12-6-18a18 18 0 0 1 36 0c0 4-1 8-3 12",
    "M26 54c-3-6-5-14-5-22a11 11 0 0 1 22 0c0 8-2 14-5 20",
    "M32 56c-2-8-3-16-3-24a3 3 0 0 1 6 0c0 6 0 12-1 18",
  ],
  insecte: ["M24 24a8 8 0 0 1 16 0", "M22 26h20v14a10 10 0 0 1-20 0z", "M32 26v24", "M22 32h-8M22 40l-8 4M42 32h8M42 40l8 4M26 20l-4-6M38 20l4-6"],
  radar: [c(32, 32, 22), c(32, 32, 14), c(32, 32, 6), "M32 32L48 16", c(42, 40, 2) + c(22, 20, 1.5)],
  globe: [c(32, 32, 22), "M10 32h44M32 10c-8 8-8 36 0 44M32 10c8 8 8 36 0 44M14 20h36M14 44h36"],
};

/** Dessine un emblème dans un contexte 2D (atlas des cristaux). */
export function dessinerEmbleme(ctx: CanvasRenderingContext2D, e: Embleme, x: number, y: number, taille: number, epaisseur = 2.4) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(taille / 64, taille / 64);
  ctx.lineWidth = epaisseur;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of EMBLEMES_SVG[e]) ctx.stroke(new Path2D(d));
  ctx.restore();
}
