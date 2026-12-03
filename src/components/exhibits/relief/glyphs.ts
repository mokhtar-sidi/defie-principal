/**
 * Emblèmes de salle (repère 24 × 24, comme les icônes de l'interface), dessinés au trait sur un canvas :
 * bannières de la rotonde et médaillon de repli du relief générique (quand le pictogramme d'une pièce manque).
 * À appeler côté client uniquement (Path2D, canvas).
 */
export type GlyphName = "sun" | "heart-pulse" | "antenna" | "orbit" | "sparkle";

interface GlyphDef {
  paths: string[];
  circles?: [number, number, number][];
  /** [cx, cy, rx, ry, rotation en degrés] */
  ellipses?: [number, number, number, number, number][];
}

export const GLYPHS: Record<GlyphName, GlyphDef> = {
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
  orbit: {
    circles: [[12, 12, 4.6]],
    ellipses: [[12, 12, 10.2, 3.4, -24]],
    paths: ["M19.6 3.6v2.2M18.5 4.7h2.2"],
  },
  sparkle: {
    paths: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"],
  },
};

/** Nom d'icône de salle (`Salle.icone`) → emblème ; icône inconnue : l'étincelle. */
export const glyphFor = (icone: string): GlyphName => (icone in GLYPHS ? (icone as GlyphName) : "sparkle");

/**
 * Trace l'emblème au trait, centré en (cx, cy), `size` pixels de côté. La couleur est celle du contexte ;
 * l'épaisseur du trait `linePx` est EN PIXELS (le tracé est mis à l'échelle de la grille 24 × 24 : sans cette
 * conversion, un `lineWidth` de 11 px deviendrait un trait de plusieurs dizaines de pixels).
 */
export function strokeGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: GlyphName,
  cx: number,
  cy: number,
  size: number,
  linePx: number = size * 0.07,
) {
  const def = GLYPHS[glyph];
  const k = size / 24;
  ctx.save();
  ctx.translate(cx - 12 * k, cy - 12 * k);
  ctx.scale(k, k);
  ctx.lineWidth = linePx / k;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const d of def.paths) ctx.stroke(new Path2D(d));
  for (const [x, y, r] of def.circles ?? []) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [x, y, rx, ry, rot] of def.ellipses ?? []) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rot * Math.PI) / 180, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
