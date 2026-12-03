"use client";

/**
 * Échelle de main : silhouette d'une main d'adulte (≈ 18,5 cm du poignet au bout du majeur) et règle de 5 cm,
 * dessinées au trait sur la table. Une seule image translucide (aucune police ni image chargée).
 * Repère de l'image : x de gauche à droite = +X, y de haut en bas = +Z (vers le spectateur).
 */
import * as THREE from "three";
import { HAND } from "./poses";

/** Zone couverte par l'image (m) : x ∈ [−0,10 ; +0,10], z ∈ [0,030 ; 0,165]. */
export const HAND_PLANE = { x0: -0.1, x1: 0.1, z0: 0.03, z1: 0.165 };
const PX_PER_MM = 6;
export const RULER = { x0: 0.012, length: 0.05, z: 0.0385, thickness: 0.0055 };

type P = [number, number];

/** Doigts : base (mm, repère de la main : x vers les doigts, y vers le bas), angle (°), longueur, largeur. */
const FINGERS: { base: P; angle: number; length: number; width: number; bend?: number }[] = [
  { base: [93, -31], angle: -7, length: 73, width: 19.5, bend: -3 },
  { base: [96, -10.5], angle: -1.5, length: 81, width: 20, bend: -1 },
  { base: [94, 11], angle: 4, length: 75, width: 19, bend: 2 },
  { base: [88, 31], angle: 13, length: 58, width: 16.5, bend: 4 },
  // pouce : plus bas sur la paume, très ouvert
  { base: [34, -31], angle: -46, length: 68, width: 22, bend: -10 },
];

export function makeHandTexture() {
  const W = Math.round((HAND_PLANE.x1 - HAND_PLANE.x0) * 1000 * PX_PER_MM);
  const H = Math.round((HAND_PLANE.z1 - HAND_PLANE.z0) * 1000 * PX_PER_MM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { texture: new THREE.CanvasTexture(canvas), dispose: () => {} };

  const toPx = (xm: number, zm: number): P => [(xm - HAND_PLANE.x0) * 1000 * PX_PER_MM, (zm - HAND_PLANE.z0) * 1000 * PX_PER_MM];
  // origine du repère « main » : poignet, centré sur HAND.centerX − longueur/2, HAND.centerZ
  const wrist = toPx(HAND.centerX - HAND.length / 2, HAND.centerZ);
  const hand = ([x, y]: P): P => [wrist[0] + x * PX_PER_MM, wrist[1] + y * PX_PER_MM];

  const silhouette = (c: CanvasRenderingContext2D, grow: number, color: string) => {
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineCap = "round";
    c.lineJoin = "round";
    // paume : polygone arrondi par un trait épais
    const palm: P[] = [
      [0, -26],
      [30, -36],
      [70, -41],
      [96, -40],
      [98, 38],
      [78, 41],
      [40, 36],
      [0, 26],
    ];
    c.beginPath();
    palm.forEach((p, i) => {
      const [px, py] = hand(p);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.closePath();
    c.fill();
    c.lineWidth = (14 + grow) * PX_PER_MM;
    c.stroke();
    // poignet : se prolonge hors de l'image côté gauche
    c.lineWidth = (50 + grow) * PX_PER_MM;
    c.beginPath();
    c.moveTo(...hand([-16, 0]));
    c.lineTo(...hand([8, 0]));
    c.stroke();
    // doigts : deux segments légèrement courbés, bout rond
    for (const f of FINGERS) {
      const a0 = THREE.MathUtils.degToRad(f.angle);
      const a1 = THREE.MathUtils.degToRad(f.angle + (f.bend ?? 0));
      const mid: P = [f.base[0] + Math.cos(a0) * f.length * 0.52, f.base[1] + Math.sin(a0) * f.length * 0.52];
      const tip: P = [mid[0] + Math.cos(a1) * f.length * 0.48, mid[1] + Math.sin(a1) * f.length * 0.48];
      c.lineWidth = (f.width + grow) * PX_PER_MM;
      c.beginPath();
      c.moveTo(...hand(f.base));
      c.lineTo(...hand(mid));
      c.lineTo(...hand(tip));
      c.stroke();
    }
    c.restore();
  };

  const layer = (grow: number) => {
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const c = off.getContext("2d");
    if (c) silhouette(c, grow, "#fff");
    return off;
  };
  const fat = layer(2.4);
  const thin = layer(0);

  // contour (≈ 1,2 mm) = silhouette épaissie moins silhouette
  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.drawImage(fat, 0, 0);
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = 1;
  ctx.drawImage(thin, 0, 0);
  ctx.restore();
  // remplissage très léger
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.09;
  ctx.drawImage(thin, 0, 0);
  ctx.restore();
  // teinte sable sur toute l'image (le blanc ci-dessus devient sable clair)
  ctx.save();
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ecd6b8";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // ── règle de 5 cm ──
  const [rx0, ry0] = toPx(RULER.x0, RULER.z - RULER.thickness / 2);
  const rw = RULER.length * 1000 * PX_PER_MM;
  const rh = RULER.thickness * 1000 * PX_PER_MM;
  ctx.save();
  ctx.strokeStyle = "rgba(236,214,184,0.78)";
  ctx.fillStyle = "rgba(236,214,184,0.12)";
  ctx.lineWidth = 1.1 * PX_PER_MM;
  ctx.beginPath();
  ctx.rect(rx0, ry0, rw, rh);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 0.6 * PX_PER_MM;
  for (let mm = 0; mm <= 50; mm += 5) {
    const x = rx0 + mm * PX_PER_MM;
    const len = mm % 10 === 0 ? rh : rh * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, ry0);
    ctx.lineTo(x, ry0 + len);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(236,214,184,0.95)";
  ctx.font = `600 ${Math.round(4.2 * PX_PER_MM)}px "Source Sans 3 Variable", "Source Sans 3", system-ui, sans-serif`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText("0", rx0 - 0.4 * PX_PER_MM, ry0 + rh + 1.2 * PX_PER_MM);
  ctx.textAlign = "right";
  ctx.fillText("5 cm", rx0 + rw + 0.4 * PX_PER_MM, ry0 + rh + 1.2 * PX_PER_MM);
  // légende de la main
  ctx.textAlign = "left";
  const [lx, ly] = hand([-2, 50]);
  ctx.fillStyle = "rgba(236,214,184,0.85)";
  ctx.fillText("main d'adulte ≈ 18 cm", Math.max(8, lx), ly);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, dispose: () => texture.dispose() };
}
