"use client";

/**
 * Flacon de vaccin antipaludique RTS,S (OMS, 2021) — taille réelle ≈ 5 cm, pensé pour une vitrine.
 * Verre à double paroi (teinte + reflets additifs, sans passe de transmission), liquide laiteux avec ménisque,
 * bouchon de caoutchouc, capsule de sertissage anodisée vert patiné, étiquette de papier SANS texte
 * (filets + petite croix) et petite boîte de carton posée à côté.
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import {
  arcPts,
  bumpTex,
  canvasTex,
  fillNoise,
  hexRgb,
  latheGeo,
  makeNoise,
  roundedBox,
  useMade,
  type Pt,
} from "./kit";

const MM = 0.001;
const VIAL_SCALE = 1.07; // 46,7 mm de verre + capsule → ≈ 5 cm
const smooth = (t: number) => t * t * (3 - 2 * t);
const toM = (pts: Pt[]): Pt[] => pts.map(([r, y]) => [r * MM, y * MM]);

const VERD = "#5f927c";
const VERD_DARK = "#41725f";
const BRASS = "#b08d4a";
const INK = "rgba(34,38,44,0.62)";

/** Paroi de verre (profil fermé : extérieur vers le haut, bague, puis intérieur vers le bas), en mm. */
function glassProfile(): Pt[] {
  const p: Pt[] = [];
  p.push([0, 1.6], [3.2, 1.4], [6.4, 0.7], [8.6, 0.08]);
  p.push(...arcPts(9.6, 2.4, 2.4, -Math.PI / 2, 0, 5));
  p.push([12, 33]);
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    p.push([12 - 4.4 * smooth(t), 33 + 6.6 * t]);
  }
  p.push([7.6, 41.4], [8.5, 41.65], [9.4, 42.0], [9.75, 42.6], [9.75, 44.0]);
  p.push(...arcPts(9.2, 44.0, 0.55, 0, Math.PI / 2, 3));
  p.push([6.9, 44.55], [6.3, 44.2], [6.3, 40.4]);
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    p.push([6.3 + 4.6 * smooth(t), 40.2 - 7.8 * t]);
  }
  p.push([10.9, 3.9]);
  p.push(...arcPts(9.4, 3.9, 1.5, 0, -Math.PI / 2, 3));
  p.push([6.5, 2.7], [3.2, 3.3], [0, 3.6]);
  return p;
}

/** Liquide laiteux avec ménisque concave au contact du verre. */
function liquidProfile(): Pt[] {
  const p: Pt[] = [[0, 3.64], [3.2, 3.34], [6.5, 2.78]];
  p.push(...arcPts(9.4, 3.9, 1.42, -Math.PI / 2, 0, 3));
  p.push([10.82, 20], [10.82, 27.0 + 0.85]);
  for (const r of [10.5, 10.0, 9.4, 8.6, 7.4, 5.5, 3, 0]) p.push([r, 27.0 + 0.85 * Math.exp(-(10.82 - r) / 1.0)]);
  return p;
}

function stopperProfile(): Pt[] {
  const p: Pt[] = [[0, 39.7], [4.8, 39.8], [5.9, 40.3], [6.18, 41.2], [6.18, 44.5], [6.4, 44.58], [9.0, 44.62]];
  p.push([9.22, 44.85], [9.24, 45.3], [8.95, 45.52]);
  p.push([6.5, 45.72], [3.5, 45.92], [1.7, 45.98], [1.1, 45.8], [0.6, 45.72], [0, 45.7]);
  return p;
}

/** Capsule de sertissage en aluminium anodisé : feuille mince, bord roulé sous la bague, œil central laissant voir le bouchon. */
function capProfile(): Pt[] {
  const p: Pt[] = [[8.9, 41.9], [9.25, 41.85], [9.6, 42.0], [9.85, 42.35], [10.1, 42.8], [10.12, 45.65]];
  p.push(...arcPts(9.62, 45.65, 0.5, 0, Math.PI / 2, 3));
  p.push([7.2, 46.15], [6.75, 46.02], [6.55, 45.6], [6.55, 45.1]);
  return p;
}

/* ───────────────────────── textures ───────────────────────── */

type G = CanvasRenderingContext2D;

function plus(g: G, cx: number, cy: number, size: number, color: string, arm = 0.36) {
  const a = (size * arm) / 2;
  const h = size / 2;
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(cx - a, cy - h, a * 2, h * 2, a * 0.45);
  g.roundRect(cx - h, cy - a, h * 2, a * 2, a * 0.45);
  g.fill();
}

function labelTexture() {
  const nz = makeNoise(31, 64);
  return canvasTex(1024, 290, (g, W, H) => {
    fillNoise(g, W, H, hexRgb("#efe7d2"), 0.016, nz, 16, 8, 4);
    // bandeaux verdigris + filets de laiton
    g.fillStyle = VERD;
    g.fillRect(0, 0, W, H * 0.12);
    g.fillRect(0, H * 0.88, W, H * 0.12);
    g.fillStyle = BRASS;
    g.fillRect(0, H * 0.12, W, 3);
    g.fillRect(0, H * 0.88 - 3, W, 3);
    // emblème central : anneau + croix
    g.strokeStyle = VERD_DARK;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(W / 2, H / 2, 66, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(W / 2, H / 2, 74, 0, Math.PI * 2);
    g.stroke();
    plus(g, W / 2, H / 2, 70, "#4f8370");
    // champs encadrés (sans texte) de part et d'autre
    g.strokeStyle = INK;
    g.lineWidth = 2;
    const field = (x: number, y: number, w: number, h: number) => {
      g.beginPath();
      g.roundRect(x, y, w, h, 6);
      g.stroke();
    };
    field(W * 0.18, H * 0.27, 210, 150);
    g.beginPath();
    g.moveTo(W * 0.18, H * 0.27 + 50);
    g.lineTo(W * 0.18 + 210, H * 0.27 + 50);
    g.moveTo(W * 0.18, H * 0.27 + 100);
    g.lineTo(W * 0.18 + 210, H * 0.27 + 100);
    g.stroke();
    field(W * 0.62, H * 0.27, 210, 150);
    g.beginPath();
    g.moveTo(W * 0.62 + 105, H * 0.27);
    g.lineTo(W * 0.62 + 105, H * 0.27 + 150);
    g.moveTo(W * 0.62, H * 0.27 + 75);
    g.lineTo(W * 0.62 + 210, H * 0.27 + 75);
    g.stroke();
    // filets fins près des bords du papier
    g.lineWidth = 1.2;
    for (const x of [26, 36, W - 36, W - 26]) {
      g.beginPath();
      g.moveTo(x, H * 0.2);
      g.lineTo(x, H * 0.8);
      g.stroke();
    }
    // petit disque de repère
    g.fillStyle = VERD_DARK;
    g.beginPath();
    g.arc(W * 0.9, H * 0.5, 9, 0, Math.PI * 2);
    g.arc(W * 0.1, H * 0.5, 9, 0, Math.PI * 2);
    g.fill();
  });
}

function cartonFaceTextures() {
  const nz = makeNoise(77, 64);
  const paper = hexRgb("#ece3cd");
  const make = (w: number, h: number, draw: (g: G, W: number, H: number) => void) =>
    canvasTex(w, h, (g, W, H) => {
      fillNoise(g, W, H, paper, 0.02, nz, 8, 8, 4);
      draw(g, W, H);
    });
  const band = (g: G, W: number, H: number, top = 0.7) => {
    g.fillStyle = VERD;
    g.fillRect(0, H * top, W, H * (1 - top));
    g.fillStyle = BRASS;
    g.fillRect(0, H * top - 3, W, 3);
  };
  const rules = (g: G, x: number, y: number, w: number, n: number, gap: number) => {
    g.strokeStyle = INK;
    g.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.moveTo(x, y + i * gap);
      g.lineTo(x + w * (i === n - 1 ? 0.62 : 1), y + i * gap);
      g.stroke();
    }
  };
  const front = make(640, 340, (g, W, H) => {
    band(g, W, H);
    plus(g, W * 0.17, H * 0.35, 86, "#4f8370");
    rules(g, W * 0.34, H * 0.2, W * 0.5, 4, 36);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(W * 0.34, H * 0.64 - 6, W * 0.24, 0.0 + 34, 4);
    g.roundRect(W * 0.62, H * 0.64 - 6, W * 0.22, 34, 4);
    g.stroke();
  });
  const back = make(640, 340, (g, W, H) => {
    band(g, W, H, 0.86);
    rules(g, W * 0.12, H * 0.2, W * 0.76, 3, 40);
  });
  const top = make(640, 300, (g, W, H) => {
    g.fillStyle = VERD;
    g.fillRect(0, 0, W, H * 0.1);
    g.fillRect(0, H * 0.9, W, H * 0.1);
    g.fillStyle = BRASS;
    g.fillRect(0, H * 0.1, W, 3);
    g.fillRect(0, H * 0.9 - 3, W, 3);
    plus(g, W * 0.5, H * 0.5, 130, "#4f8370");
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(W * 0.5, H * 0.5, 92, 0, Math.PI * 2);
    g.stroke();
  });
  const bottom = make(640, 300, (g, W, H) => rules(g, W * 0.2, H * 0.4, W * 0.6, 2, 30));
  const endA = make(300, 340, (g, W, H) => {
    band(g, W, H, 0.76);
    plus(g, W * 0.5, H * 0.38, 90, "#4f8370");
    g.strokeStyle = "rgba(34,38,44,0.35)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, H * 0.5);
    g.lineTo(W, H * 0.5);
    g.stroke();
  });
  const endB = make(300, 340, (g, W, H) => {
    band(g, W, H, 0.76);
    g.strokeStyle = "rgba(34,38,44,0.45)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, H * 0.46);
    g.lineTo(W, H * 0.46);
    g.stroke();
    g.fillStyle = "rgba(60,52,40,0.28)";
    g.beginPath();
    g.ellipse(W / 2, H * 0.46, 34, 15, 0, 0, Math.PI * 2);
    g.fill();
  });
  // ordre des matériaux d'une boîte : +x, −x, +y, −y, +z, −z
  return [endA, endB, top, bottom, front, back];
}

/* ───────────────────────── composant ───────────────────────── */

export default function FlaconRTSS({ explode = 0 }: ExhibitProps) {
  const k = useMade(() => {
    const glass = latheGeo(toM(glassProfile()), 40);
    const liquid = latheGeo(toM(liquidProfile()), 36);
    const stopper = latheGeo(toM(stopperProfile()), 32);
    const cap = latheGeo(toM(capProfile()), 40);
    const labelR = 12.12 * MM;
    const label = new THREE.CylinderGeometry(labelR, labelR, 18 * MM, 56, 1, true, -(5 * Math.PI) / 6, (5 * Math.PI) / 3);
    const labelBack = new THREE.CylinderGeometry(labelR - 0.0001, labelR - 0.0001, 18 * MM, 56, 1, true, -(5 * Math.PI) / 6, (5 * Math.PI) / 3);
    const carton = roundedBox(0.058, 0.027, 0.03, 0.0007, 2);

    const nz = makeNoise(5, 64);
    const speck = bumpTex(128, 128, (u, v) => nz.fbm(u * 32, v * 32, 3));
    const paperBump = bumpTex(256, 256, (u, v) => 0.6 * nz.fbm(u * 32, v * 32, 4) + 0.4 * nz.n(u * 64, v * 64));
    const labelTex = labelTexture();
    const faces = cartonFaceTextures();

    const mats = {
      // verre : teinte très légère + couche de reflets additifs (pas de transmission = peu coûteux)
      glassTint: new THREE.MeshPhysicalMaterial({
        color: "#d3e9e1",
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 0.5,
      }),
      glassShine: new THREE.MeshPhysicalMaterial({
        color: "#000000",
        roughness: 0.03,
        metalness: 0,
        ior: 1.5,
        specularIntensity: 1,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 0.85,
      }),
      liquid: new THREE.MeshPhysicalMaterial({
        color: "#d9d1bd",
        emissive: "#4a4030",
        emissiveIntensity: 0.1,
        roughness: 0.4,
        metalness: 0,
        envMapIntensity: 0.55,
      }),
      stopper: new THREE.MeshStandardMaterial({ color: "#464a50", roughness: 0.72, metalness: 0, bumpMap: speck ?? undefined, bumpScale: 0.6, envMapIntensity: 0.5 }),
      cap: new THREE.MeshPhysicalMaterial({
        color: "#86b8a2",
        roughness: 0.4,
        metalness: 0.78,
        clearcoat: 0.3,
        clearcoatRoughness: 0.4,
        side: THREE.DoubleSide,
        envMapIntensity: 1.5,
      }),
      label: new THREE.MeshStandardMaterial({ color: "#ffffff", map: labelTex ?? undefined, bumpMap: paperBump ?? undefined, bumpScale: 0.35, roughness: 0.82, metalness: 0, envMapIntensity: 0.5 }),
      labelBack: new THREE.MeshStandardMaterial({ color: "#d9d1bb", roughness: 0.9, side: THREE.BackSide }),
      carton: faces.map(
        (map) =>
          new THREE.MeshStandardMaterial({ color: "#ffffff", map: map ?? undefined, bumpMap: paperBump ?? undefined, bumpScale: 0.5, roughness: 0.86, metalness: 0, envMapIntensity: 0.45 }),
      ),
    };
    return { glass, liquid, stopper, cap, label, labelBack, carton, mats, textures: [speck, paperBump, labelTex, ...faces] };
  });
  const m = k.mats;

  return (
    <group>
      {/* le flacon (un peu agrandi pour atteindre ≈ 5 cm) */}
      <group position={[-0.022, 0, 0.008]} rotation={[0, 0.62, 0]} scale={VIAL_SCALE}>
        <mesh geometry={k.liquid} material={m.liquid} castShadow />
        <mesh geometry={k.label} material={m.label} position={[0, 16 * MM, 0]} castShadow />
        <mesh geometry={k.labelBack} material={m.labelBack} position={[0, 16 * MM, 0]} />
        <mesh geometry={k.stopper} material={m.stopper} position={[0, explode * 0.02, 0]} castShadow />
        <mesh geometry={k.cap} material={m.cap} position={[0, explode * 0.034, 0]} castShadow />
        <mesh geometry={k.glass} material={m.glassTint} renderOrder={2} />
        <mesh geometry={k.glass} material={m.glassShine} renderOrder={3} castShadow />
      </group>

      {/* la boîte de carton, posée à plat à côté */}
      <mesh geometry={k.carton} material={m.carton} position={[0.022, 0.0135, -0.026]} rotation={[0, 0.5, 0]} castShadow />
    </group>
  );
}
