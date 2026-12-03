"use client";

/**
 * Bibliothèque hors-ligne (2032) — objet IMAGINÉ : un boîtier de poche-bibliothèque d'environ 25 cm, qui diffuse
 * des livres, des cours et des nouvelles sans réseau. Coque en grès sable émaillé, plateaux de chêne, haut-parleur
 * à grille perforée, cadran de laiton gradué de 1 à 9 (les « rayons »), anneau d'état ivoire chaud, petit bouton,
 * fente de carte mémoire, antenne télescopique courte, trois pieds. Aucun logo, aucune marque.
 * Repère : origine = centre de la base, face avant vers +Z, +Y vers le haut, 1 unité = 1 m (échelle maquette).
 */
import * as THREE from "three";
import type { ExhibitProps } from "../types";
import { useQuality } from "@/lib/quality";
import { useAssets, useSharedTextures } from "./kit/assets";
import { canUseDOM, ctx2d, newCanvas, paintPixels, toTexture, type Disposable } from "./kit/canvas";
import { boxProjectUV, buildLathe, discProfile, domeGeometry, extrudeShape, ringProfile, roundedRectShape, slabGeometry } from "./kit/geometry";
import { fbm2, noise2 } from "./kit/noise";
import { useOak } from "./kit/oak";
import { radialGlowTexture, rgb, speckleTextures } from "./kit/textures";

const HALF_PI = Math.PI / 2;

/* ───────────── Cotes (m) ───────────── */
const W = 0.25; // largeur du boîtier
const H = 0.135; // hauteur
const D = 0.09; // profondeur
const RC = 0.022; // rayon des angles (vue de face)
const BV = 0.009; // arrondi des arêtes avant / arrière
const FOOT_H = 0.012;
const BY = FOOT_H; // dessous du corps
const TOP_PLATE = 0.0034;

const SPK = { x: -0.0625, y: 0, r: 0.0475 }; // haut-parleur (centre dans le repère de la face)
const DIAL = { x: 0.0625, y: 0.012, plate: 0.037 };
const BTN = { x: 0.095, y: -0.0445 };
const SLOT = { x: 0.047, y: -0.0445 };
const ANT = { x: 0.083, z: -0.008 };

/* ───────────── Cadran : émail ivoire, graduations 1 à 9 ───────────── */

function dialTexture(q: number): THREE.CanvasTexture | null {
  if (!canUseDOM()) return null;
  const S = Math.round(512 * q);
  const c = newCanvas(S, S);
  const base = rgb("#d9cbaa");
  paintPixels(c, (x, y, o) => {
    const f = fbm2((x / S) * 6, (y / S) * 6, 52, 3);
    const n = noise2(x * 0.5, y * 0.5, 51);
    const t = 0.5 + (f - 0.5) * 0.35 + (n - 0.5) * 0.12;
    o[0] = base[0] * (0.88 + 0.2 * t);
    o[1] = base[1] * (0.88 + 0.2 * t);
    o[2] = base[2] * (0.88 + 0.2 * t);
  });
  const ctx = ctx2d(c);
  const sc = S / (2 * DIAL.plate); // pixels par mètre
  const cx = S / 2;
  const at = (r: number, th: number): [number, number] => [cx + r * sc * Math.sin(th), cx - r * sc * Math.cos(th)];
  const ink = "#26285c";
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.9;
  // filet circulaire fin
  ctx.lineWidth = 0.00035 * sc;
  ctx.beginPath();
  ctx.arc(cx, cx, 0.0357 * sc, 0, Math.PI * 2);
  ctx.stroke();
  // graduations : 41 traits sur 270°
  const a0 = (-135 * Math.PI) / 180;
  const sweep = (270 * Math.PI) / 180;
  for (let i = 0; i <= 40; i++) {
    const th = a0 + (sweep * i) / 40;
    const major = i % 5 === 0;
    const [x1, y1] = at(major ? 0.0286 : 0.0309, th);
    const [x2, y2] = at(0.0344, th);
    ctx.lineWidth = (major ? 0.0006 : 0.00032) * sc;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // chiffres des rayons
  ctx.font = `600 ${(0.0036 * sc).toFixed(1)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let k = 0; k < 9; k++) {
    const th = a0 + (sweep * k) / 8;
    const [tx, ty] = at(0.0262, th);
    ctx.fillText(String(k + 1), tx, ty);
  }
  // point d'index au sommet de l'arc mort
  ctx.globalAlpha = 0.8;
  const [dx, dy] = at(0.0318, Math.PI);
  ctx.beginPath();
  ctx.arc(dx, dy, 0.0007 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  return toTexture(c, { srgb: true });
}

/* ───────────── Géométries ───────────── */

/** Corps : boîtier en « coussin » (angles et arêtes arrondis), z de −D/2 à +D/2. */
function bodyGeometry(): THREE.BufferGeometry {
  const g = extrudeShape(roundedRectShape(W - 2 * BV, H - 2 * BV, RC - BV), D, BV, 3, 8, Math.PI / 4);
  g.translate(0, 0, -D / 2);
  return boxProjectUV(g, 1);
}

/** Bouton de cadran moleté : engrenage fin extrudé le long de +Z, arêtes vives. */
function knobGeometry(): THREE.BufferGeometry {
  const teeth = 20;
  const n = teeth * 4;
  const R = 0.0227;
  const gap = 0.0009;
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const r = i % 4 === 0 || i % 4 === 3 ? R - gap : R;
    if (i === 0) sh.moveTo(r * Math.cos(a), r * Math.sin(a));
    else sh.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  sh.closePath();
  return extrudeShape(sh, 0.0165, 0.0008, 1, 4, Math.PI / 8);
}

/** Grille de haut-parleur : trous disposés en quinconce dans un disque de rayon `r`. */
function holePositions(r: number, pitch: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const row = pitch * 0.866;
  for (let j = -9; j <= 9; j++) {
    const y = j * row;
    const off = j % 2 === 0 ? 0 : pitch / 2;
    for (let i = -10; i <= 10; i++) {
      const x = i * pitch + off;
      if (Math.hypot(x, y) <= r) out.push([x, y]);
    }
  }
  return out;
}

/** Cylindre / disque plein à coins arrondis, axe le long de +Z (pour la face avant). */
const discZ = (r: number, h: number, b: number, seg = 40) => buildLathe(discProfile(r, 0, h, { b, steps: 2 }), seg).rotateX(HALF_PI);
const ringZ = (rIn: number, rOut: number, h: number, b: number, seg = 48) => buildLathe(ringProfile(rIn, rOut, 0, h, { b, steps: 2 }), seg).rotateX(HALF_PI);

/* ───────────── Ressources ───────────── */

type Tex = { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture } | null;

function makeAssets(q: number, oak: Tex, ceramic: Tex) {
  const dispose: Disposable[] = [];
  const keep = <T extends Disposable>(x: T): T => {
    dispose.push(x);
    return x;
  };

  const dial = keep(dialTexture(q));

  const mats = {
    ceramic: keep(
      new THREE.MeshPhysicalMaterial({
        map: ceramic?.map ?? null,
        normalMap: ceramic?.normal ?? null,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: ceramic?.rough ?? null,
        roughness: 1,
        color: ceramic ? "#d5d0c8" : "#a28a66",
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
        envMapIntensity: 0.6,
      }),
    ),
    wood: keep(
      new THREE.MeshStandardMaterial({
        map: oak?.map ?? null,
        normalMap: oak?.normal ?? null,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughnessMap: oak?.rough ?? null,
        roughness: 1,
        color: oak ? "#9a8977" : "#7a5632",
        envMapIntensity: 0.4,
      }),
    ),
    brass: keep(new THREE.MeshStandardMaterial({ color: "#b49659", metalness: 0.9, roughness: 0.42, envMapIntensity: 1.0 })),
    brassDark: keep(new THREE.MeshStandardMaterial({ color: "#8a7345", metalness: 0.9, roughness: 0.4, envMapIntensity: 0.9 })),
    grille: keep(new THREE.MeshStandardMaterial({ color: "#6a5a3f", metalness: 0.85, roughness: 0.55, envMapIntensity: 0.8 })),
    steel: keep(new THREE.MeshStandardMaterial({ color: "#a9adb5", metalness: 1, roughness: 0.3, envMapIntensity: 0.9 })),
    enamel: keep(new THREE.MeshPhysicalMaterial({ map: dial, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.5, color: dial ? "#ffffff" : "#d9cbaa" })),
    hole: keep(new THREE.MeshStandardMaterial({ color: "#0a090b", roughness: 0.95 })),
    led: keep(new THREE.MeshStandardMaterial({ color: "#3a2f22", roughness: 0.45, emissive: new THREE.Color("#ffd9a2"), emissiveIntensity: 1.5 })),
    rubber: keep(new THREE.MeshStandardMaterial({ color: "#2a211b", roughness: 0.82 })),
    ivory: keep(new THREE.MeshPhysicalMaterial({ color: "#c9bb99", roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.55 })),
    card: keep(new THREE.MeshStandardMaterial({ color: "#1c2030", roughness: 0.5, envMapIntensity: 0.6 })),
    slot: keep(new THREE.MeshStandardMaterial({ color: "#0b0a0d", roughness: 0.9 })),
    ink: keep(new THREE.MeshStandardMaterial({ color: "#1a1612", roughness: 0.6 })),
  };

  const glowTex = keep(
    radialGlowTexture([[0, "rgba(255,225,170,0)"], [0.55, "rgba(255,225,170,0)"], [0.67, "rgba(255,226,172,0.35)"], [0.8, "rgba(255,215,150,0.1)"], [1, "rgba(255,205,130,0)"]], 256),
  );
  const glow = glowTex
    ? keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }))
    : null;

  /* coque et plateaux */
  const body = keep(bodyGeometry());
  const topPlate = keep(slabGeometry(0.19, 0.056, TOP_PLATE, 0.012, 0.0009, 2, 6));
  const backPlate = keep(slabGeometry(0.2, 0.098, TOP_PLATE, 0.01, 0.0009, 2, 6).rotateX(-HALF_PI));
  const foot = keep(buildLathe(discProfile(0.011, 0, FOOT_H + 0.001, { b: 0.0018, steps: 2 }), 28));

  /* haut-parleur : cerclage, plaque, trous instanciés */
  const spkRing = keep(ringZ(SPK.r, SPK.r + 0.0045, 0.0028, 0.0009, 64));
  const spkPlate = keep(discZ(SPK.r, 0.0016, 0.0005, 64));
  const holeGeo = keep(new THREE.CircleGeometry(0.0013, 8));
  const hp = holePositions(0.0432, 0.0058);
  const holes = new THREE.InstancedMesh(holeGeo, mats.hole, hp.length);
  const m4 = new THREE.Matrix4();
  hp.forEach(([x, y], i) => holes.setMatrixAt(i, m4.makeTranslation(SPK.x + x, SPK.y + y, 0.0021)));
  holes.instanceMatrix.needsUpdate = true;
  holes.frustumCulled = false;
  keep(holes);

  /* cadran */
  const dialPlate = keep(new THREE.CircleGeometry(DIAL.plate, 64));
  const ledRing = keep(new THREE.TorusGeometry(0.0386, 0.0012, 6, 72));
  const dialBezel = keep(ringZ(0.0402, 0.0436, 0.003, 0.0009, 72));
  const knob = keep(knobGeometry());
  const knobCap = keep(discZ(0.0166, 0.0016, 0.0007, 40));
  const pointer = keep(new THREE.BoxGeometry(0.0018, 0.0086, 0.0009));
  const glowDisc = keep(new THREE.CircleGeometry(0.058, 64));

  /* bouton, fente et carte mémoire */
  const btnRing = keep(ringZ(0.0087, 0.0106, 0.0022, 0.0006, 32));
  const btnCap = keep(discZ(0.0083, 0.0046, 0.0016, 32));
  const slotG = keep(extrudeShape(roundedRectShape(0.03, 0.0048, 0.0019), 0.0006, 0.0001, 1, 4, Math.PI / 4));
  const cardG = keep(slabGeometry(0.0235, 0.0075, 0.0019, 0.0006, 0.0003, 1, 3));
  const cardStrip = keep(new THREE.BoxGeometry(0.0155, 0.0006, 0.0034));

  /* antenne télescopique : trois brins, collerettes de laiton, perle */
  const antParts: Array<{ g: THREE.BufferGeometry; m: "steel" | "brass" }> = [];
  const ant = (r: number, y0: number, y1: number, m: "steel" | "brass", b = r * 0.3) =>
    antParts.push({ g: keep(buildLathe(discProfile(r, y0, y1, { b, steps: 1 }), 14)), m });
  ant(0.0075, 0, 0.0075, "brass", 0.0018);
  ant(0.0034, 0.007, 0.039, "steel");
  ant(0.0043, 0.036, 0.0405, "brass", 0.0009);
  ant(0.0027, 0.039, 0.069, "steel");
  ant(0.0036, 0.066, 0.0705, "brass", 0.0008);
  ant(0.002, 0.069, 0.097, "steel");
  const antTip = keep(new THREE.SphereGeometry(0.0036, 10, 7));

  /* vis du panneau arrière */
  const screwGeo = keep(domeGeometry(10, 2, 0.5));
  const screws = new THREE.InstancedMesh(screwGeo, mats.brass, 4);
  const qx = new THREE.Quaternion().setFromEuler(new THREE.Euler(-HALF_PI, 0, 0));
  [
    [-0.09, 0.04],
    [0.09, 0.04],
    [-0.09, -0.04],
    [0.09, -0.04],
  ].forEach(([x, y], i) => {
    m4.compose(new THREE.Vector3(x, y, -TOP_PLATE + 0.0002), qx, new THREE.Vector3(0.0033, 0.0033, 0.0033));
    screws.setMatrixAt(i, m4);
  });
  screws.instanceMatrix.needsUpdate = true;
  screws.frustumCulled = false;
  keep(screws);

  return {
    value: { mats, glow, body, topPlate, backPlate, foot, spkRing, spkPlate, holes, dialPlate, ledRing, dialBezel, knob, knobCap, pointer, glowDisc, btnRing, btnCap, slotG, cardG, cardStrip, antParts, antTip, screws },
    dispose,
  };
}

/* ───────────── Composant ───────────── */

const FEET: Array<[number, number]> = [
  [-0.088, 0.026],
  [0.088, 0.026],
  [0, -0.027],
];

export default function RadioBibliotheque(_props: ExhibitProps) {
  const { tier } = useQuality();
  const q = tier === "low" ? 0.6 : 1;
  const oak = useOak(q);
  const ceramic = useSharedTextures(`ceramic-sand-${q}`, () =>
    speckleTextures(41, q, {
      base: "#a99478",
      mottle: "#93805f",
      mottleAmt: 0.5,
      speck: "#5e4b33",
      speckAlpha: 0.55,
      density: 160000,
      grain: 5,
      normalStrength: 0.9,
      roughBase: 0.45,
      tile: 0.1,
      size: 512,
    }),
  );
  const A = useAssets(() => makeAssets(q, oak, ceramic), [q, oak, ceramic]);
  const topY = BY + H;
  const KNOB_ROT = (-38 * Math.PI) / 180;

  return (
    <group>
      {/* pieds */}
      {FEET.map(([x, z], i) => (
        <mesh key={i} geometry={A.foot} material={A.mats.rubber} position={[x, 0, z]} castShadow receiveShadow />
      ))}

      {/* corps en grès émaillé */}
      <mesh geometry={A.body} material={A.mats.ceramic} position={[0, BY + H / 2, 0]} castShadow receiveShadow />

      {/* plateaux de chêne : dessus et dos (vissé) */}
      <mesh geometry={A.topPlate} material={A.mats.wood} position={[0, topY - 0.0006, 0]} castShadow receiveShadow />
      <group position={[0, BY + H / 2, -D / 2 + 0.0006]}>
        <mesh geometry={A.backPlate} material={A.mats.wood} castShadow receiveShadow />
        <primitive object={A.screws} />
      </group>

      {/* face avant : repère local centré sur la face (x droite, y haut, z vers le spectateur) */}
      <group position={[0, BY + H / 2, D / 2]}>
        {/* haut-parleur */}
        <group position={[SPK.x, SPK.y, 0]}>
          <mesh geometry={A.spkRing} material={A.mats.ceramic} castShadow receiveShadow />
          <mesh geometry={A.spkPlate} material={A.mats.grille} position={[0, 0, 0.0004]} receiveShadow />
        </group>
        <primitive object={A.holes} />

        {/* cadran, anneau d'état, bouton moleté */}
        <group position={[DIAL.x, DIAL.y, 0]}>
          <mesh geometry={A.dialPlate} material={A.mats.enamel} position={[0, 0, 0.0006]} receiveShadow />
          <mesh geometry={A.ledRing} material={A.mats.led} position={[0, 0, 0.0009]} />
          <mesh geometry={A.dialBezel} material={A.mats.brass} castShadow receiveShadow />
          {A.glow && <mesh geometry={A.glowDisc} material={A.glow} position={[0, 0, 0.0018]} renderOrder={2} />}
          <group position={[0, 0, 0.0016]} rotation={[0, 0, KNOB_ROT]}>
            <mesh geometry={A.knob} material={A.mats.brass} castShadow receiveShadow />
            <mesh geometry={A.knobCap} material={A.mats.brassDark} position={[0, 0, 0.0165 - 0.0003]} castShadow />
            <mesh geometry={A.pointer} material={A.mats.ink} position={[0, 0.0118, 0.0165 + 0.0013]} />
          </group>
        </group>

        {/* petit bouton */}
        <group position={[BTN.x, BTN.y, 0]}>
          <mesh geometry={A.btnRing} material={A.mats.brass} castShadow receiveShadow />
          <mesh geometry={A.btnCap} material={A.mats.ivory} position={[0, 0, 0.0004]} castShadow receiveShadow />
        </group>

        {/* fente de carte mémoire et carte à demi insérée */}
        <group position={[SLOT.x, SLOT.y, 0]}>
          <mesh geometry={A.slotG} material={A.mats.slot} position={[0, 0, 0]} />
          <mesh geometry={A.cardG} material={A.mats.card} position={[0, -0.00095, 0.004]} castShadow receiveShadow />
          <mesh geometry={A.cardStrip} material={A.mats.ivory} position={[0, 0.00122, 0.0058]} />
        </group>
      </group>

      {/* antenne télescopique, légèrement inclinée */}
      <group position={[ANT.x, topY + TOP_PLATE - 0.0012, ANT.z]} rotation={[0.05, 0, -0.14]}>
        {A.antParts.map((p, i) => (
          <mesh key={i} geometry={p.g} material={A.mats[p.m]} castShadow />
        ))}
        <mesh geometry={A.antTip} material={A.mats.brass} position={[0, 0.0985, 0]} castShadow />
      </group>
    </group>
  );
}
