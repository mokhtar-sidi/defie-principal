"use client";

/**
 * Billet tactile (2029) — objet IMAGINÉ : billet de musée en carton sable épais (≈ 12 cm), relief tactile
 * (filets et points dessinant une vague), anneau de laiton marqué d'un pictogramme sonore. Il flotte à quelques
 * millimètres au-dessus d'un petit lecteur en galet de pierre sombre dont le pourtour émet une lueur ivoire chaude.
 * Pensé pour une vitrine. Aucun logo, aucune marque : texte imprimé en français uniquement.
 * Repère : origine = centre du socle du galet, +Y vers le haut, 1 unité = 1 m (échelle maquette).
 */
import { useRef } from "react";
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { useQuality } from "@/lib/quality";
import { useAssets, useSharedTextures } from "./kit/assets";
import { blurField, canUseDOM, ctx2d, grayCanvas, newCanvas, normalMapFromHeights, paintPixels, toTexture, type Disposable } from "./kit/canvas";
import {
  archProfile,
  arcPts,
  boxProjectUV,
  buildLathe,
  domeGeometry,
  extrudeShape,
  lp,
  mergeGeos,
  ringProfile,
  roundedRectPoints,
  slabGeometry,
  sweepProfile,
  type LathePt,
} from "./kit/geometry";
import { clamp, fbm2, noise2, smoothstep } from "./kit/noise";
import { applyRaking, useRakingUniforms, type RakeUniforms } from "./kit/raking";
import { radialGlowTexture, rgb, speckleTextures } from "./kit/textures";

const HALF_PI = Math.PI / 2;

/* ───────────── Cotes (m) ───────────── */
const TL = 0.12; // longueur du billet (axe X)
const TW = 0.064; // largeur (axe Z)
const TT = 0.0026; // épaisseur du carton
const TR = 0.0065; // rayon des coins
const GAP = 0.0065; // jeu entre le galet et le billet
const PR = 0.062; // rayon du galet
const PH = 0.0165; // hauteur du galet
const P_DOME = 0.0008; // bombé de la face supérieure
const P_BT = 0.0085; // rayon d'arrondi du dessus
const P_BB = 0.0025; // rayon d'arrondi du dessous
const RING_X = 0.0425; // centre de l'anneau sonore
const PERF_X = 0.026; // ligne de perforation
const WAVE_X0 = -0.052;
const WAVE_L = 0.072;
const WAVE_A = 0.0042;
const WAVE_LAMBDA = 0.036;

const waveZ = (x: number, phase: number) => WAVE_A * Math.sin((2 * Math.PI * (x - WAVE_X0)) / WAVE_LAMBDA + phase);

/* ───────────── Textures du carton imprimé ───────────── */

function cardTextures(q: number) {
  if (!canUseDOM()) return null;
  const W = Math.round(1024 * q);
  const H = Math.round((W * TW) / TL);
  const s = W / TL; // pixels par mètre
  const base = rgb("#b79c76");
  const dark = rgb("#9a8260");
  const hm = new Float32Array(W * H);
  const map = newCanvas(W, H);
  paintPixels(map, (x, y, o) => {
    const u = x / W;
    const v = y / H;
    const f1 = fbm2(u * 11, v * 6, 31, 4);
    const f2 = noise2(x * 0.6, y * 0.6, 32);
    const f3 = noise2(x * 0.07, y * 1.3, 33) * 0.5 + noise2(x * 1.2, y * 0.05, 34) * 0.5;
    const t = clamp(0.42 + (f1 - 0.5) * 0.8 + (f2 - 0.5) * 0.3 + (f3 - 0.5) * 0.25);
    const d = Math.min(x, W - 1 - x, y, H - 1 - y) / s;
    const wear = 1 - 0.1 * (1 - smoothstep(0, 0.0016, d));
    o[0] = (base[0] + (dark[0] - base[0]) * t) * wear;
    o[1] = (base[1] + (dark[1] - base[1]) * t) * wear;
    o[2] = (base[2] + (dark[2] - base[2]) * t) * wear;
    hm[y * W + x] = 0.5 + (f1 - 0.5) * 0.25 + (f2 - 0.5) * 0.5 + (f3 - 0.5) * 0.35;
  });

  const ctx = ctx2d(map);
  const px = (x: number) => (x + TL / 2) * s;
  const pz = (z: number) => (z + TW / 2) * s;

  /* impression : encre indigo (lisible seulement de près) */
  const ink = "#2a2c63";
  const spaced = (text: string, x: number, y: number, gap: number) => {
    let cx = x;
    for (const ch of text) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + gap;
    }
  };
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.92;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${(0.0036 * s).toFixed(1)}px Georgia, "Times New Roman", serif`;
  spaced("MÉMOIRES DE 2046", px(-0.0525), pz(-0.0245), 0.0007 * s);
  ctx.globalAlpha = 0.78;
  ctx.font = `italic ${(0.0021 * s).toFixed(1)}px Georgia, "Times New Roman", serif`;
  spaced("Billet tactile · lecture sonore · scénario imaginé, 2029", px(-0.0525), pz(0.0248), 0.00028 * s);
  ctx.font = `600 ${(0.0019 * s).toFixed(1)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "center";
  spaced("ENTRÉE", px(RING_X) - 0.0053 * s, pz(0.0215), 0.0004 * s);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;

  /* perforation : petits trous sombres, creusés aussi dans la carte de hauteurs */
  const holes: Array<[number, number]> = [];
  for (let j = 0; j < 16; j++) holes.push([px(PERF_X), pz(-0.0262 + j * 0.0035)]);
  const hr = 0.00064 * s;
  for (const [hx, hy] of holes) {
    ctx.fillStyle = "#2a2018";
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(235,214,170,0.55)";
    ctx.lineWidth = Math.max(1, 0.00016 * s);
    ctx.beginPath();
    ctx.arc(hx, hy, hr + ctx.lineWidth * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    const r2 = Math.ceil(hr * 1.9);
    for (let yy = Math.max(0, Math.floor(hy - r2)); yy <= Math.min(H - 1, Math.ceil(hy + r2)); yy++) {
      for (let xx = Math.max(0, Math.floor(hx - r2)); xx <= Math.min(W - 1, Math.ceil(hx + r2)); xx++) {
        const d = Math.hypot(xx - hx, yy - hy) / hr;
        const k = d < 1 ? -0.9 : d < 1.9 ? 0.25 * (1 - (d - 1) / 0.9) : 0;
        hm[yy * W + xx] += k;
      }
    }
  }

  const smooth = blurField(hm, W, H, 1, false);
  const normal = normalMapFromHeights(smooth, W, H, 2.4, false);
  const rough = new Float32Array(hm.length);
  for (let i = 0; i < rough.length; i++) rough[i] = clamp(0.88 - (hm[i] - 0.5) * 0.25);
  const rep: [number, number] = [1 / TL, 1 / TW];
  const off: [number, number] = [0.5, 0.5];
  return {
    map: toTexture(map, { srgb: true, repeat: rep, offset: off }),
    normal: toTexture(normal, { repeat: rep, offset: off }),
    rough: toTexture(grayCanvas(rough, W, H), { repeat: rep, offset: off }),
  };
}

/* ───────────── Géométries ───────────── */

/** Galet-lecteur : tore aplati, dessus légèrement bombé, normales exactes. */
function pebbleProfile(): LathePt[] {
  const P: LathePt[] = [lp(0, 0, 0, -1)];
  P.push(...arcPts(PR - P_BB, P_BB, P_BB, -HALF_PI, 0, 3));
  const yc = PH - P_BT - P_DOME;
  P.push(...arcPts(PR - P_BT, yc, P_BT, 0, HALF_PI, 7));
  const r0 = PR - P_BT;
  const n = 6;
  for (let k = 1; k <= n; k++) {
    const r = r0 * (1 - k / n);
    const slope = (2 * P_DOME * r) / (r0 * r0);
    const l = Math.hypot(slope, 1);
    P.push(lp(r, PH - P_DOME * (r / r0) * (r / r0), slope / l, 1 / l));
  }
  return P;
}

/** Filets en relief : trois vagues et un cadre arrondi. */
function reliefGeometry(): THREE.BufferGeometry {
  const up = new THREE.Vector3(0, 1, 0);
  const arch = archProfile(0.0009, 0.0009, 4, 0.0003);
  const parts: THREE.BufferGeometry[] = [];
  const zc = [-0.0185, -0.0125, -0.0065];
  zc.forEach((z0, k) => {
    const n = 48;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const x = WAVE_X0 + (WAVE_L * i) / n;
      pts.push(new THREE.Vector3(x, TT, z0 + waveZ(x, k * 0.32)));
    }
    const e = 0.03;
    parts.push(
      sweepProfile(pts, arch, {
        up,
        scale: (t) => {
          const d = Math.min(t, 1 - t);
          return d >= e ? 1 : Math.max(0.05, Math.sqrt(1 - ((e - d) / e) * ((e - d) / e)));
        },
      }),
    );
  });
  const frame = roundedRectPoints(TL - 0.008, TW - 0.008, 0.0035, 5, TT);
  parts.push(sweepProfile(frame, archProfile(0.0006, 0.0006, 4, 0.0002), { up, closed: true }));
  const g = mergeGeos(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** Pictogramme « haut-parleur + ondes » à plat (extrudé vers +Y). */
function iconGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const dx = 0.0003;
  const sp = new THREE.Shape();
  sp.moveTo(-0.0058 + dx, -0.0017);
  sp.lineTo(-0.0038 + dx, -0.0017);
  sp.lineTo(-0.0006 + dx, -0.004);
  sp.lineTo(-0.0006 + dx, 0.004);
  sp.lineTo(-0.0038 + dx, 0.0017);
  sp.lineTo(-0.0058 + dx, 0.0017);
  sp.closePath();
  parts.push(extrudeShape(sp, 0.0009, 0.0002, 1, 6, Math.PI / 4));
  for (const [ri, ro] of [
    [0.003, 0.0038],
    [0.005, 0.0058],
  ]) {
    const a = (36 * Math.PI) / 180;
    const sh = new THREE.Shape();
    sh.absarc(-0.0006 + dx, 0, ro, -a, a, false);
    sh.absarc(-0.0006 + dx, 0, ri, a, -a, true);
    sh.closePath();
    parts.push(extrudeShape(sh, 0.0009, 0.0002, 1, 10, Math.PI / 4));
  }
  const g = mergeGeos(parts);
  parts.forEach((p) => p.dispose());
  g.rotateX(-HALF_PI);
  return g;
}

/* ───────────── Ressources ───────────── */

type StoneTex = { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture } | null;

function makeAssets(q: number, stone: StoneTex, rake: RakeUniforms) {
  const dispose: Disposable[] = [];
  const keep = <T extends Disposable>(x: T): T => {
    dispose.push(x);
    return x;
  };

  const card = cardTextures(q);
  if (card) dispose.push(card.map, card.normal, card.rough);

  const mats = {
    cardTop: keep(
      applyRaking(
        new THREE.MeshPhysicalMaterial({
          map: card?.map ?? null,
          normalMap: card?.normal ?? null,
          normalScale: new THREE.Vector2(0.8, 0.8),
          roughnessMap: card?.rough ?? null,
          roughness: 1,
          color: "#ffffff",
          sheen: 0.4,
          sheenRoughness: 0.8,
          sheenColor: new THREE.Color("#e9d3a8"),
          envMapIntensity: 0.55,
        }),
        rake,
      ),
    ),
    cardEdge: keep(new THREE.MeshStandardMaterial({ color: "#a58b62", roughness: 0.92, envMapIntensity: 0.5 })),
    ink: keep(
      applyRaking(
        new THREE.MeshPhysicalMaterial({ color: "#23255c", roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 0.7 }),
        rake,
      ),
    ),
    brass: keep(new THREE.MeshStandardMaterial({ color: "#a28850", metalness: 1, roughness: 0.38, envMapIntensity: 0.95 })),
    stone: keep(
      new THREE.MeshStandardMaterial({
        map: stone?.map ?? null,
        normalMap: stone?.normal ?? null,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: stone?.rough ?? null,
        roughness: 1,
        color: stone ? "#ffffff" : "#34353f",
        envMapIntensity: 0.55,
      }),
    ),
    led: keep(new THREE.MeshStandardMaterial({ color: "#3a2f22", roughness: 0.45, emissive: new THREE.Color("#ffd49a"), emissiveIntensity: 1.25 })),
  };

  /* halos additifs (lueur ivoire chaude) */
  const additive = (tex: THREE.CanvasTexture | null, opacity: number) =>
    tex
      ? keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity, side: THREE.DoubleSide }))
      : null;
  const floorTex = keep(
    radialGlowTexture([[0, "rgba(255,214,150,0.55)"], [0.62, "rgba(255,214,150,0.5)"], [0.75, "rgba(255,205,135,0.17)"], [1, "rgba(255,200,120,0)"]], 256),
  );
  const rimTex = keep(
    radialGlowTexture([[0, "rgba(255,225,170,0)"], [0.72, "rgba(255,225,170,0)"], [0.93, "rgba(255,228,175,0.38)"], [0.985, "rgba(255,230,180,0.55)"], [1, "rgba(255,230,180,0)"]], 256),
  );
  const poolTex = keep(radialGlowTexture([[0, "rgba(255,225,170,0.4)"], [0.5, "rgba(255,215,150,0.14)"], [1, "rgba(255,205,130,0)"]], 256));
  const glow = { floor: additive(floorTex, 0.45), rim: additive(rimTex, 0.5), pool: additive(poolTex, 0.4) };

  const pebble = keep(boxProjectUV(buildLathe(pebbleProfile(), 60), 1));
  const band = keep(new THREE.CylinderGeometry(PR + 0.0004, PR + 0.0004, 0.0022, 64, 1, true).translate(0, 0.0047, 0));
  const slab = keep(slabGeometry(TL, TW, TT, TR, 0.0006, 2, 8));
  const relief = keep(reliefGeometry());
  const ring = keep(buildLathe(ringProfile(0.0092, 0.0118, 0, 0.0011, { b: 0.00035, steps: 1 }), 40));
  const icon = keep(iconGeometry());
  const discBig = keep(new THREE.CircleGeometry(0.105, 72).rotateX(-HALF_PI));
  const discRim = keep(new THREE.CircleGeometry(PR - P_BT, 72).rotateX(-HALF_PI));
  const discPool = keep(new THREE.CircleGeometry(0.054, 56).rotateX(-HALF_PI));

  /* points tactiles : trois rangées suivant la même vague, taille légèrement modulée */
  const rows = [0.0045, 0.0105, 0.0165];
  const count = rows.length * 17;
  const domeG = keep(domeGeometry(8, 2, 0.55));
  const dots = new THREE.InstancedMesh(domeG, keep(applyRaking(new THREE.MeshPhysicalMaterial({ color: "#23255c", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.22, envMapIntensity: 0.7 }), rake)), count);
  const m4 = new THREE.Matrix4();
  let n = 0;
  rows.forEach((z0, k) => {
    for (let i = 0; i < 17; i++) {
      const x = WAVE_X0 + i * 0.0042;
      const r = 0.0013 + 0.0004 * (0.5 + 0.5 * Math.sin((2 * Math.PI * (x - WAVE_X0)) / WAVE_LAMBDA + k * 0.32 + HALF_PI));
      m4.makeScale(r, r, r).setPosition(x, TT - 0.0002, z0 + waveZ(x, k * 0.32));
      dots.setMatrixAt(n++, m4);
    }
  });
  dots.instanceMatrix.needsUpdate = true;
  dots.castShadow = true;
  dots.frustumCulled = false;
  keep(dots);

  return {
    value: { mats, glow, pebble, band, slab, relief, ring, icon, discBig, discRim, discPool, dots },
    dispose,
  };
}

/* ───────────── Composant ───────────── */

export default function BilletTactile(_props: ExhibitProps) {
  const { tier } = useQuality();
  const q = tier === "low" ? 0.6 : 1;
  const stone = useSharedTextures(`stone-slate-${q}`, () =>
    speckleTextures(21, q, {
      base: "#3b3c47",
      mottle: "#52535f",
      mottleAmt: 0.55,
      speck: "#a2a3b0",
      speckAlpha: 0.5,
      density: 150000,
      grain: 6,
      normalStrength: 1.1,
      roughBase: 0.52,
      tile: 0.08,
      size: 512,
    }),
  );
  const root = useRef<THREE.Group>(null);
  // lumière rasante venant de la gauche : le relief du billet accroche la lumière
  const rake = useRakingUniforms(root, [-0.9, 0.18, 0.2], "#ffd6a0", 0.6);
  const A = useAssets(() => makeAssets(q, stone, rake), [q, stone, rake]);

  return (
    <group ref={root}>
      {/* lecteur : galet sombre, bandeau lumineux sur le pourtour */}
      <mesh geometry={A.pebble} material={A.mats.stone} castShadow receiveShadow />
      <mesh geometry={A.band} material={A.mats.led} />
      {A.glow.floor && <mesh geometry={A.discBig} material={A.glow.floor} position={[0, 0.0007, 0]} renderOrder={2} />}
      {A.glow.rim && <mesh geometry={A.discRim} material={A.glow.rim} position={[0, PH - P_DOME * 0.8 + 0.0003, 0]} renderOrder={2} />}
      {A.glow.pool && <mesh geometry={A.discPool} material={A.glow.pool} position={[0, PH + GAP * 0.5, 0]} renderOrder={2} />}

      {/* billet flottant, très légèrement incliné */}
      <group position={[0, PH + GAP, 0]} rotation={[-0.02, -0.08, 0.018]}>
        <mesh geometry={A.slab} material={[A.mats.cardTop, A.mats.cardEdge]} castShadow receiveShadow />
        <mesh geometry={A.relief} material={A.mats.ink} castShadow />
        <primitive object={A.dots} />
        <mesh geometry={A.ring} material={A.mats.brass} position={[RING_X, TT - 0.0001, 0]} castShadow />
        <mesh geometry={A.icon} material={A.mats.brass} position={[RING_X, TT - 0.0001, 0]} castShadow />
      </group>
    </group>
  );
}
