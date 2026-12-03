"use client";

/**
 * Glacière de vaccins connectée (Trarza, 2038 — scénario imaginé) — ≈ 40 cm.
 * Coque sable/ivoire en plastique rotomoulé, couvercle indigo légèrement entrouvert, poignées d'extrémité,
 * charnières et fermoirs de laiton, capteur incliné sur le couvercle avec LED d'alerte et afficheur émissif sobre
 * (jauge de température : zone sûre vert patiné, seuil d'alerte ambre).
 * `explode` (0..1) ouvre le couvercle et révèle le plateau de flacons.
 */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { COLORS } from "@/components/three/palette";
import { useQuality } from "@/lib/quality";
import type { ExhibitProps } from "../types";
import {
  bumpTex,
  canvasTex,
  crossGeometry,
  extrudeSmooth,
  hexRgb,
  latheGeo,
  makeNoise,
  mulberry32,
  patinaTex,
  ringY,
  roundedBox,
  roundedPolygonPoints,
  roundedRectShape,
  useMade,
  type Pt,
} from "./kit";

const L = 0.4; // longueur (X)
const W = 0.27; // largeur (Z) ; l'avant est +Z, les charnières sont à l'arrière (−Z)
const H_B = 0.19; // hauteur de la coque
const LID_H = 0.068;
const R_C = 0.036; // rayon des angles
const WALL = 0.024;
const HINGE_Y = H_B + 0.0045;
const HINGE_Z = -W / 2 - 0.0045;
const AMBER = "#e9a23b";
const SAFE = "#7dbb9f";

/* ───────────────────────── textures ───────────────────────── */

/** Plastique rotomoulé : fond uni + mouchetures fines (tuile raccordable, UV en mètres → repeat). */
function speckleTex(base: string, dark: string, light: string, seed: number) {
  const rnd = mulberry32(seed);
  return canvasTex(
    256,
    256,
    (g, W2, H2) => {
      g.fillStyle = base;
      g.fillRect(0, 0, W2, H2);
      for (let i = 0; i < 2200; i++) {
        const x = rnd() * W2;
        const y = rnd() * H2;
        const s = 0.8 + rnd() * 1.6;
        g.fillStyle = rnd() < 0.62 ? dark : light;
        g.globalAlpha = 0.05 + rnd() * 0.14;
        g.fillRect(x, y, s, s);
        // raccord : on répète les mouchetures qui débordent
        if (x < 3) g.fillRect(x + W2, y, s, s);
        if (y < 3) g.fillRect(x, y + H2, s, s);
      }
      g.globalAlpha = 1;
    },
    { repeat: true },
  );
}

/** Afficheur : lecture de température + jauge à segments (sûr = vert patiné, alerte = ambre). Émissif, sobre. */
function displayTexture() {
  return canvasTex(640, 230, (g, W2, H2) => {
    const bg = g.createLinearGradient(0, 0, 0, H2);
    bg.addColorStop(0, "#0a100e");
    bg.addColorStop(1, "#0e1613");
    g.fillStyle = bg;
    g.fillRect(0, 0, W2, H2);
    g.strokeStyle = "rgba(125,187,159,0.22)";
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(8, 8, W2 - 16, H2 - 16, 14);
    g.stroke();

    // lecture
    g.fillStyle = AMBER;
    g.font = "700 84px 'Source Sans 3', ui-sans-serif, system-ui, sans-serif";
    g.textBaseline = "alphabetic";
    g.fillText("8,6", 38, 100);
    g.font = "600 40px 'Source Sans 3', ui-sans-serif, system-ui, sans-serif";
    g.fillText("°C", 186, 100);

    // pictogramme d'alerte (triangle + point d'exclamation dessinés, sans texte)
    g.strokeStyle = AMBER;
    g.lineWidth = 6;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(560, 36);
    g.lineTo(600, 100);
    g.lineTo(520, 100);
    g.closePath();
    g.stroke();
    g.fillStyle = AMBER;
    g.fillRect(556.5, 56, 7, 22);
    g.beginPath();
    g.arc(560, 88, 4.2, 0, Math.PI * 2);
    g.fill();

    // jauge 0 → 12 °C : 36 segments
    const x0 = 36;
    const x1 = W2 - 36;
    const n = 36;
    const gap = 4;
    const cw = (x1 - x0 - gap * (n - 1)) / n;
    const reading = 8.6;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * 12;
      const lit = t <= reading;
      const col = t < 2 ? "#4c5f57" : t <= 8 ? SAFE : AMBER;
      g.globalAlpha = lit ? 1 : 0.2;
      g.fillStyle = col;
      g.fillRect(x0 + i * (cw + gap), 128, cw, 46);
    }
    g.globalAlpha = 1;
    // repères 2 et 8 °C
    g.strokeStyle = "rgba(243,235,216,0.75)";
    g.lineWidth = 3;
    g.fillStyle = "rgba(243,235,216,0.8)";
    g.font = "600 26px 'Source Sans 3', ui-sans-serif, system-ui, sans-serif";
    g.textAlign = "center";
    for (const T of [2, 8]) {
      const x = x0 + ((x1 - x0) * T) / 12;
      g.beginPath();
      g.moveTo(x, 120);
      g.lineTo(x, 182);
      g.stroke();
      g.fillText(String(T), x, 212);
    }
    // curseur
    const xr = x0 + ((x1 - x0) * reading) / 12;
    g.fillStyle = "#f3ebd8";
    g.beginPath();
    g.moveTo(xr, 122);
    g.lineTo(xr - 11, 106);
    g.lineTo(xr + 11, 106);
    g.closePath();
    g.fill();
  });
}

/* ───────────────────────── géométries ───────────────────────── */

function buildBody() {
  const b = 0.005;
  const bt = 0.006;
  const shape = roundedRectShape(L - 2 * b, W - 2 * b, R_C - b, 7, { w: L - 2 * WALL + 2 * b, h: W - 2 * WALL + 2 * b, r: R_C - WALL + b });
  const g = extrudeSmooth(shape, { depth: H_B - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, bt);
  g.rotateX(-Math.PI / 2);
  return g;
}

function buildLid() {
  const b = 0.007;
  const bt = 0.0075;
  const shape = roundedRectShape(L - 2 * b, W - 2 * b, R_C - b, 7);
  const g = extrudeSmooth(shape, { depth: LID_H - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, bt);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Plaque en biseau pour le capteur : profil trapézoïdal (Z, Y) extrudé le long de X. */
function buildModule() {
  const prof: Pt[] = [[-0.027, 0], [0.027, 0], [0.027, 0.011], [-0.027, 0.042]];
  const shape = new THREE.Shape(roundedPolygonPoints(prof, 0.0035, 4));
  const w = 0.13;
  const g = extrudeSmooth(shape, { depth: w - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(w - 0.004) / 2);
  g.rotateY(-Math.PI / 2); // x_shape → z, extrusion → x
  return g;
}

function buildVialLathe(): THREE.BufferGeometry {
  const pts: Pt[] = [[0, 0], [9.0, 0], [10.0, 1.2], [10.0, 22], [8.6, 24.6], [5.8, 26.6], [5.8, 28.2], [0, 28.2]];
  return latheGeo(
    pts.map(([r, y]) => [r * 0.001, y * 0.001] as Pt),
    12,
  );
}

/* ───────────────────────── composant ───────────────────────── */

export default function GlaciereAlerte({ explode = 0 }: ExhibitProps) {
  const { reducedMotion } = useQuality();
  const ledRef = useRef<THREE.MeshStandardMaterial>(null);
  const haloRef = useRef<THREE.MeshBasicMaterial>(null);

  const k = useMade(() => {
    const noise = makeNoise(13, 64);
    const body = buildBody();
    const lid = buildLid();
    const rib = ringY({ w: L + 0.006, d: W + 0.006, r: R_C + 0.003 }, { w: L - 0.004, d: W - 0.004, r: R_C - 0.002 }, 0.008, 0.0016);
    const bumper = ringY({ w: L + 0.006, d: W + 0.006, r: R_C + 0.003 }, { w: L - 0.01, d: W - 0.01, r: R_C - 0.005 }, 0.03, 0.005);
    const gasket = ringY({ w: L - 0.022, d: W - 0.022, r: R_C - 0.012 }, { w: L - 0.046, d: W - 0.046, r: R_C - 0.024 }, 0.008, 0.002);
    const liner = roundedBox(L - 2 * WALL - 0.0016, H_B - 0.012, W - 2 * WALL - 0.0016, 0.012, 2);
    const foamPlate = roundedBox(L - 0.062, 0.007, W - 0.062, 0.003, 2);
    const floor = roundedBox(L - 2 * WALL - 0.002, 0.008, W - 2 * WALL - 0.002, 0.003, 1);
    const panel = roundedBox(0.108, 0.0016, 0.108, 0.012, 2);
    const cross = crossGeometry(0.074, 0.0032);
    const topPanel = extrudeSmooth(roundedRectShape(0.31, 0.19, 0.034, 6), { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0014, bevelSegments: 2, curveSegments: 4 });
    topPanel.rotateX(-Math.PI / 2);

    const handleBar = roundedBox(0.016, 0.024, 0.126, 0.0055, 2);
    const handlePost = roundedBox(0.048, 0.024, 0.016, 0.004, 2);
    const grip = roundedBox(0.019, 0.026, 0.08, 0.0075, 2);
    const hingeBarrel = new THREE.CylinderGeometry(0.0065, 0.0065, 0.056, 20, 1);
    hingeBarrel.rotateZ(Math.PI / 2);
    const hingePin = new THREE.CylinderGeometry(0.0034, 0.0034, 0.064, 12, 1);
    hingePin.rotateZ(Math.PI / 2);
    const leaf = roundedBox(0.056, 0.05, 0.0022, 0.0009, 1);
    const screw = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0016, 10, 1);
    screw.rotateX(Math.PI / 2);
    const lever = roundedBox(0.036, 0.056, 0.011, 0.0035, 2);
    const keeper = roundedBox(0.04, 0.026, 0.005, 0.002, 1);
    const keeperPin = new THREE.CylinderGeometry(0.0032, 0.0032, 0.03, 12, 1);
    keeperPin.rotateZ(Math.PI / 2);
    const leverPin = new THREE.CylinderGeometry(0.0034, 0.0034, 0.046, 12, 1);
    leverPin.rotateZ(Math.PI / 2);

    const module = buildModule();
    const bezel = roundedBox(0.112, 0.0018, 0.047, 0.003, 1);
    const display = new THREE.PlaneGeometry(0.088, 0.0314);
    const ledDome = new THREE.SphereGeometry(0.0048, 16, 10);
    const halo = new THREE.SphereGeometry(0.0085, 14, 8);
    const antenna = new THREE.CylinderGeometry(0.0034, 0.0044, 0.026, 12, 1);
    const antennaCap = new THREE.SphereGeometry(0.0034, 12, 6);

    // plateau de flacons (visible à l'ouverture)
    const rackShape = roundedRectShape(0.3, 0.17, 0.012, 5);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        const hole = new THREE.Path();
        hole.absarc(-0.1 + c * 0.05, -0.034 + r * 0.068, 0.0108, 0, Math.PI * 2, true);
        rackShape.holes.push(hole);
      }
    }
    const rack = extrudeSmooth(rackShape, { depth: 0.022, bevelEnabled: false, curveSegments: 12 });
    rack.rotateX(-Math.PI / 2);
    const vialBody = buildVialLathe();
    const vialCap = new THREE.CylinderGeometry(0.0077, 0.0077, 0.0075, 12, 1);

    const patina = patinaTex(256, 17);
    const ivoryMap = speckleTex("#e4d3b2", "#9d8660", "#fbf3df", 3);
    if (ivoryMap) ivoryMap.repeat.set(9, 9);
    const indigoMap = speckleTex("#2b2c5e", "#101128", "#6c70b8", 4);
    if (indigoMap) indigoMap.repeat.set(9, 9);
    const stipple = bumpTex(256, 256, (u, v) => 0.65 * noise.fbm(u * 64, v * 64, 3) + 0.35 * noise.n(u * 128, v * 128));
    if (stipple) stipple.repeat.set(9, 9);
    const dispTex = displayTexture();

    const plastic = (map: THREE.Texture | null, roughness: number) =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        map: map ?? undefined,
        bumpMap: stipple ?? undefined,
        bumpScale: 0.6,
        roughness,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.95,
      });

    const mats = {
      body: plastic(ivoryMap, 0.52),
      lid: plastic(indigoMap, 0.46),
      sandDark: new THREE.MeshPhysicalMaterial({ color: "#cbb48a", roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.9 }),
      indigo: new THREE.MeshPhysicalMaterial({ color: "#2a2b5c", roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.95 }),
      indigoDeep: new THREE.MeshPhysicalMaterial({ color: "#1d1e44", roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, envMapIntensity: 0.9 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#222227", roughness: 0.88, metalness: 0, envMapIntensity: 0.4 }),
      grip: new THREE.MeshStandardMaterial({ color: "#2b2c32", roughness: 0.82, metalness: 0, bumpMap: stipple ?? undefined, bumpScale: 1.1, envMapIntensity: 0.5 }),
      foam: new THREE.MeshStandardMaterial({ color: "#efeadf", roughness: 0.96, metalness: 0, envMapIntensity: 0.6 }),
      foamInside: new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.97, metalness: 0, side: THREE.BackSide, envMapIntensity: 0.5 }),
      panel: new THREE.MeshStandardMaterial({ color: "#f4ecd9", roughness: 0.6, metalness: 0, envMapIntensity: 0.7 }),
      cross: new THREE.MeshStandardMaterial({ color: "#ffffff", map: patina ?? undefined, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.9 }),
      brass: new THREE.MeshStandardMaterial({ color: COLORS.brass400, roughness: 0.27, metalness: 1, envMapIntensity: 1.6 }),
      graphite: new THREE.MeshPhysicalMaterial({ color: "#16171c", roughness: 0.38, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 1.1 }),
      display: new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: dispTex ?? undefined, emissiveIntensity: 1.5, roughness: 0.85, metalness: 0, envMapIntensity: 0.04 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#000000",
        roughness: 0.16,
        metalness: 0,
        ior: 1.45,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        envMapIntensity: 0.16,
      }),
      vial: new THREE.MeshStandardMaterial({ color: "#dfe9e2", roughness: 0.3, metalness: 0, envMapIntensity: 0.8 }),
      vialCap: new THREE.MeshStandardMaterial({ color: "#5f927c", roughness: 0.4, metalness: 0.7, envMapIntensity: 1.2 }),
    };
    // positions des flacons (plateau 2 × 5)
    const slots: [number, number][] = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) slots.push([-0.1 + c * 0.05, -0.034 + r * 0.068]);
    return { body, lid, rib, bumper, gasket, liner, floor, foamPlate, panel, cross, topPanel, handleBar, handlePost, grip, hingeBarrel, hingePin, leaf, screw, lever, keeper, keeperPin, leverPin, module, bezel, display, ledDome, halo, antenna, antennaCap, rack, vialBody, vialCap, slots, mats, textures: [patina, ivoryMap, indigoMap, stipple, dispTex] };
  });
  const m = k.mats;
  const angle = 0.1 + explode * 1.5;

  // LED d'alerte : respiration douce (figée si l'utilisateur réduit les animations)
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0.25 : 0.5 + 0.5 * Math.sin(clock.elapsedTime * 2.6);
    if (ledRef.current) ledRef.current.emissiveIntensity = 0.7 + 1.3 * t;
    if (haloRef.current) haloRef.current.opacity = 0.04 + 0.1 * t;
  });

  const handles = useMemo(() => [1, -1], []);
  const latchXs = useMemo(() => [-0.125, 0.125], []);
  const hingeXs = useMemo(() => [-0.115, 0.115], []);

  return (
    <group>
      {/* ───────── coque ───────── */}
      <mesh geometry={k.body} material={m.body} castShadow />
      <mesh geometry={k.liner} material={m.foamInside} position={[0, 0.012 + (H_B - 0.012) / 2, 0]} />
      <mesh geometry={k.floor} material={m.foam} position={[0, 0.008, 0]} />
      <mesh geometry={k.rib} material={m.sandDark} position={[0, 0.05, 0]} castShadow />
      <mesh geometry={k.bumper} material={m.indigoDeep} castShadow />

      {/* plateau de flacons : visible quand le couvercle s'ouvre */}
      {explode > 0.04 && (
        <group position={[0, 0.012, 0]}>
          <mesh geometry={k.rack} material={m.foam} castShadow />
          {k.slots.map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <mesh geometry={k.vialBody} material={m.vial} castShadow />
              <mesh geometry={k.vialCap} material={m.vialCap} position={[0, 0.0318, 0]} castShadow />
            </group>
          ))}
        </group>
      )}

      {/* plaque blanche + croix médicale verte patinée, face avant */}
      <mesh geometry={k.panel} material={m.panel} position={[0, 0.108, W / 2 + 0.0006]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={k.cross} material={m.cross} position={[0, 0.108, W / 2 + 0.0016]} castShadow />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sy) => (
        <mesh key={`${sx}${sy}`} geometry={k.screw} material={m.brass} position={[sx * 0.047, 0.108 + sy * 0.047, W / 2 + 0.0017]} />
      )))}

      {/* poignées rigides aux deux extrémités */}
      {handles.map((s) => (
        <group key={s} position={[s * (L / 2), 0.105, 0]} scale={[s, 1, 1]}>
          <mesh geometry={k.handlePost} material={m.indigo} position={[0.02, 0, 0.054]} castShadow />
          <mesh geometry={k.handlePost} material={m.indigo} position={[0.02, 0, -0.054]} castShadow />
          <mesh geometry={k.handleBar} material={m.indigo} position={[0.036, 0, 0]} castShadow />
          <mesh geometry={k.grip} material={m.grip} position={[0.0365, 0, 0]} castShadow />
        </group>
      ))}

      {/* gâches de laiton des fermoirs */}
      {latchXs.map((x) => (
        <group key={x}>
          <mesh geometry={k.keeper} material={m.brass} position={[x, H_B - 0.034, W / 2 + 0.0026]} castShadow />
          <mesh geometry={k.keeperPin} material={m.brass} position={[x, H_B - 0.034, W / 2 + 0.0088]} castShadow />
        </group>
      ))}

      {/* charnières : fûts de laiton, platines côté coque */}
      {hingeXs.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh geometry={k.hingeBarrel} material={m.brass} position={[0, HINGE_Y, HINGE_Z]} castShadow />
          <mesh geometry={k.hingePin} material={m.brass} position={[0, HINGE_Y, HINGE_Z]} castShadow />
          <mesh geometry={k.leaf} material={m.brass} position={[0, HINGE_Y - 0.027, -W / 2 - 0.0011]} castShadow />
          {[-0.018, 0.018].map((dx) => (
            <mesh key={dx} geometry={k.screw} material={m.graphite} position={[dx, HINGE_Y - 0.036, -W / 2 - 0.0026]} />
          ))}
        </group>
      ))}

      {/* ───────── couvercle : pivote autour de l'axe des charnières ───────── */}
      <group position={[0, HINGE_Y, HINGE_Z]} rotation={[-angle, 0, 0]}>
        {/* repère local du couvercle : centre du dessous du couvercle ; avant = +Z */}
        <group position={[0, -0.0045, W / 2 + 0.0045]}>
          <mesh geometry={k.lid} material={m.lid} castShadow />
          <mesh geometry={k.topPanel} material={m.lid} position={[0, LID_H - 0.0012, 0]} castShadow />
          {/* dessous : plateau isolant + joint d'étanchéité */}
          <mesh geometry={k.foamPlate} material={m.foam} position={[0, -0.0035, 0]} />
          <mesh geometry={k.gasket} material={m.rubber} position={[0, -0.0072, 0]} />

          {/* capteur : plaque inclinée, afficheur, LED d'alerte, antenne */}
          <group position={[0.07, LID_H + 0.0016, W * 0.24]}>
            <mesh geometry={k.module} material={m.graphite} castShadow />
            <group position={[0, 0.0278, 0.0016]} rotation={[-1.049, 0, 0]}>
              <mesh geometry={k.bezel} material={m.graphite} position={[0, 0, -0.0008]} rotation={[Math.PI / 2, 0, 0]} />
              <mesh geometry={k.display} material={m.display} position={[0, 0, 0.0002]} />
              <mesh geometry={k.display} material={m.glass} position={[0, 0, 0.0009]} renderOrder={4} />
              {[-1, 1].flatMap((sx) => [-1, 1].map((sy) => (
                <mesh key={`${sx}${sy}`} geometry={k.screw} material={m.brass} position={[sx * 0.0527, sy * 0.0192, 0.0001]} />
              )))}
              {/* LED d'alerte (ambre), posée à droite de l'afficheur */}
              <group position={[0.0585, 0, 0.0012]}>
                <mesh geometry={k.ledDome}>
                  <meshStandardMaterial ref={ledRef} color="#2a1206" emissive="#ff6a0a" emissiveIntensity={1.4} roughness={0.25} />
                </mesh>
                <mesh geometry={k.halo} renderOrder={5}>
                  <meshBasicMaterial ref={haloRef} color="#ff8a24" transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              </group>
            </group>
            {/* antenne au dos du capteur */}
            <mesh geometry={k.antenna} material={m.graphite} position={[-0.048, 0.0535, -0.0205]} castShadow />
            <mesh geometry={k.antennaCap} material={m.graphite} position={[-0.048, 0.0665, -0.0205]} />
          </group>
        </group>

        {/* platines côté couvercle */}
        {hingeXs.map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh geometry={k.leaf} material={m.brass} position={[0, 0.027, 0.0034]} castShadow />
            {[-0.018, 0.018].map((dx) => (
              <mesh key={dx} geometry={k.screw} material={m.graphite} position={[dx, 0.036, 0.0018]} />
            ))}
          </group>
        ))}

        {/* leviers de fermoir : pendants et écartés de la paroi (couvercle déverrouillé) */}
        {latchXs.map((x) => (
          <group key={x} position={[x, 0.018, W + 0.0065]} rotation={[-0.55, 0, 0]}>
            <mesh geometry={k.leverPin} material={m.brass} castShadow />
            <mesh geometry={k.lever} material={m.indigo} position={[0, -0.026, 0.0035]} castShadow />
          </group>
        ))}
      </group>
    </group>
  );
}
