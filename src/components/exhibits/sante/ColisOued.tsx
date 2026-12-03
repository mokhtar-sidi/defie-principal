"use client";

/**
 * Le colis de l'oued (2035 — scénario imaginé) — diorama d'environ 60 cm : une rivière sèche en crue entre deux berges de sable,
 * un câble tendu entre deux mâts, un chariot qui porte un colis médical blanc à croix verdigris et, sur l'autre rive,
 * le dispensaire dont la porte verdigris est le motif du récit.
 * `explode` (0..1) soulève l'eau puis le câble, le chariot et le colis au-dessus du relief.
 */
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COLORS } from "@/components/three/palette";
import { useQuality } from "@/lib/quality";
import type { ExhibitProps } from "../types";
import { crossGeometry, latheGeo, patinaTex, ringY, rodGeo, roundedBox, roundedRectShape, strapRingGeometry, tubeGeo, useMade, type Pt } from "./kit";
import {
  PAD,
  SLAB,
  WL,
  blobTexture,
  buildSkirts,
  buildTerrain,
  buildWaterFaces,
  buildWaterSurface,
  doorTexture,
  foamTexture,
  groundY,
  plasterTexture,
  rockGeometry,
  sandBump,
  solarTexture,
  strataTexture,
  terrainTexture,
  tuftTexture,
  waterMapTexture,
  waterNormal,
  windowTexture,
} from "./oued";

/* ───────────────────────── plan du diorama ───────────────────────── */

const BASE_Y = SLAB + PAD.y; // sol plat sous le dispensaire
const YAW = -0.56; // la façade (porte verdigris) regarde la rivière et le visiteur
const BW = 0.082; // dispensaire : largeur (X local), hauteur, profondeur
const BH = 0.058;
const BD = 0.064;
const DOOR_Z = 0.01;
const DOOR_W = 0.018;
const DOOR_H = 0.036;
const DOOR_Y = 0.0045;

const FOOT_H = 0.006; // dessus de l'ancrage béton au-dessus du sol
const MAST_H = 0.135;
const ARM = 0.012;
const ARM_Y = FOOT_H + 0.0018 + MAST_H - 0.008;

const T_PAR = 0.47; // position du chariot le long du câble
const SAG_LOAD = 0.026; // flèche du câble sous la charge
const PARCEL = { l: 0.04, h: 0.028, d: 0.028 };
const PARCEL_TOP = -0.0245; // dessus du colis, dans le repère du chariot
const BUCKLE_Y = 0.0159;

const MASTS = [
  { x: -0.232, z: 0.06, dir: 1, pegs: [[-0.264, 0.012], [-0.264, 0.108]] as [number, number][] },
  { x: 0.228, z: 0.03, dir: -1, pegs: [[0.262, -0.022], [0.262, 0.082]] as [number, number][] },
].map((m) => ({ ...m, gy: groundY(m.x, m.z) }));

const A = new THREE.Vector3(MASTS[0].x + MASTS[0].dir * ARM, MASTS[0].gy + ARM_Y - 0.0045, MASTS[0].z);
const B = new THREE.Vector3(MASTS[1].x + MASTS[1].dir * ARM, MASTS[1].gy + ARM_Y - 0.0045, MASTS[1].z);
const T = A.clone().lerp(B, T_PAR).add(new THREE.Vector3(0, -SAG_LOAD, 0));

const ROCKS = [
  { x: -0.045, z: 0.115, r: 0.0165, sy: 0.026, ry: 0.4, seed: 11, detail: 2, foam: true, wet: true },
  { x: 0.078, z: -0.058, r: 0.013, sy: 0.022, ry: 1.9, seed: 23, detail: 2, foam: true, wet: true },
  { x: -0.028, z: -0.122, r: 0.011, sy: 0.02, ry: 0.9, seed: 37, detail: 2, foam: true, wet: true },
  { x: -0.118, z: 0.152, r: 0.017, sy: 0.018, ry: 2.6, seed: 41, detail: 2, foam: false, wet: false },
  { x: 0.158, z: 0.128, r: 0.012, sy: 0.013, ry: 0.2, seed: 53, detail: 1, foam: false, wet: false },
  { x: -0.098, z: -0.012, r: 0.0095, sy: 0.01, ry: 1.2, seed: 67, detail: 1, foam: false, wet: false },
  { x: 0.2, z: -0.13, r: 0.014, sy: 0.015, ry: 2.2, seed: 71, detail: 2, foam: false, wet: false },
].map((r) => ({ ...r, gy: groundY(r.x, r.z) }));

const TUFTS: [number, number, number, number][] = [
  [-0.165, 0.1, 1, 0.3],
  [-0.268, 0.125, 1.25, 1.1],
  [0.245, -0.085, 1.1, 2.1],
  [0.272, 0.12, 0.9, 0.6],
  [-0.268, -0.135, 1.2, 1.7],
  [0.17, -0.145, 1, 2.6],
  [-0.125, -0.155, 0.85, 0.2],
  [0.205, 0.155, 1.1, 1.4],
];

/* ───────────────────────── fabrication des formes ───────────────────────── */

const merge = (list: THREE.BufferGeometry[]) => mergeGeometries(list) ?? list[0];

/** Cadre rectangulaire plat (porte, fenêtre) dans le plan XY, extrudé vers +Z. */
function frameGeo(w: number, h: number, t: number, depth: number): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(roundedRectShape(w + 2 * t, h + 2 * t, 0.0004, 1, { w, h, r: 0.0002 }), { depth, bevelEnabled: false, curveSegments: 1 });
}

/** Mât d'acier : platine, fût effilé, deux colliers, calotte et bras vers la rivière (dir = ±1). */
function mastGeo(dir: number): THREE.BufferGeometry {
  const flange = new THREE.CylinderGeometry(0.0088, 0.0092, 0.0018, 18, 1);
  flange.translate(0, 0.0009, 0);
  const tube = new THREE.CylinderGeometry(0.0026, 0.0038, MAST_H, 14, 1);
  tube.translate(0, 0.0018 + MAST_H / 2, 0);
  const collar = (y: number) => {
    const g = new THREE.CylinderGeometry(0.0047, 0.0047, 0.0022, 14, 1);
    g.translate(0, y, 0);
    return g;
  };
  const cap = new THREE.SphereGeometry(0.0036, 12, 8);
  cap.scale(1, 0.8, 1);
  cap.translate(0, 0.0018 + MAST_H, 0);
  const arm = rodGeo(new THREE.Vector3(0, ARM_Y, 0), new THREE.Vector3(dir * ARM, ARM_Y, 0), 0.0016, 8);
  const link = rodGeo(new THREE.Vector3(dir * ARM, ARM_Y, 0), new THREE.Vector3(dir * ARM, ARM_Y - 0.0034, 0), 0.0007, 5);
  return merge([flange, tube, collar(0.042), collar(0.09), cap, arm, link]);
}

/** Galet de chariot à gorge (axe Z). */
function wheelGeo(): THREE.BufferGeometry {
  const profile: Pt[] = [
    [0.0012, -0.0024],
    [0.0049, -0.0024],
    [0.0049, -0.0024],
    [0.0049, -0.0014],
    [0.0038, 0],
    [0.0049, 0.0014],
    [0.0049, 0.0024],
    [0.0049, 0.0024],
    [0.0012, 0.0024],
  ];
  const g = latheGeo(profile, 14);
  g.rotateX(Math.PI / 2);
  return g;
}

function cablePts(a: THREE.Vector3, b: THREE.Vector3, sag: number, n = 12) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(b, t);
    p.y -= sag * 4 * t * (1 - t);
    pts.push(p);
  }
  return pts;
}

/* ───────────────────────── composant ───────────────────────── */

export default function ColisOued({ explode = 0 }: ExhibitProps) {
  const { reducedMotion } = useQuality();
  const swingRef = useRef<THREE.Group>(null);

  const k = useMade(() => {
    const patina = patinaTex(256, 21);
    const terrainTex = terrainTexture();
    const bump = sandBump();
    const strata = strataTexture();
    const waterTex = waterMapTexture();
    const waterN = waterNormal();
    if (waterN) waterN.repeat.set(3, 2);
    const foam = foamTexture();
    const tuft = tuftTexture();
    const blob = blobTexture();
    const plaster = plasterTexture(7);
    const door = doorTexture();
    const win = windowTexture();
    const solar = solarTexture();

    // relief, eau, socle
    const terrain = buildTerrain();
    const skirts = buildSkirts();
    const waterSurf = buildWaterSurface();
    const waterFaces = buildWaterFaces();
    const slab = roundedBox(0.622, SLAB, 0.402, 0.003, 1);
    const frame = ringY({ w: 0.618, d: 0.398, r: 0.004 }, { w: 0.604, d: 0.384, r: 0.002 }, 0.0052, 0.0008);

    // rochers, herbes, ombres peintes
    const rocks = ROCKS.map((r) => rockGeometry(r.seed, r.detail));
    const tuftGeo = (() => {
      const a = new THREE.PlaneGeometry(0.02, 0.016);
      a.translate(0, 0.008, 0);
      const b = a.clone();
      b.rotateY(Math.PI / 2);
      return merge([a, b]);
    })();
    const ground = new THREE.PlaneGeometry(1, 1);
    ground.rotateX(-Math.PI / 2);

    // dispensaire
    const plinth = roundedBox(BW + 0.004, 0.007, BD + 0.004, 0.0012, 1);
    const walls = roundedBox(BW, BH, BD, 0.0018, 1);
    const parapet = ringY({ w: BW + 0.006, d: BD + 0.006, r: 0.003 }, { w: BW - 0.003, d: BD - 0.003, r: 0.002 }, 0.007, 0.0012);
    const roof = roundedBox(BW - 0.002, 0.0016, BD - 0.002, 0.0006, 1);
    const doorFrame = frameGeo(DOOR_W, DOOR_H, 0.0024, 0.0022);
    const doorLeaf = new THREE.PlaneGeometry(DOOR_W, DOOR_H);
    const handle = new THREE.CylinderGeometry(0.0006, 0.0006, 0.0075, 6, 1);
    const knob = new THREE.SphereGeometry(0.0011, 8, 6);
    const step = roundedBox(0.026, 0.0035, 0.03, 0.0012, 1);
    const winFrame = frameGeo(0.014, 0.016, 0.0018, 0.0018);
    const winPane = new THREE.PlaneGeometry(0.014, 0.016);
    const sill = roundedBox(0.0045, 0.0016, 0.019, 0.0004, 1);
    const plaque = roundedBox(0.01, 0.01, 0.0016, 0.0004, 1);
    const plusSign = crossGeometry(0.0072, 0.0006);
    const solarFrame = roundedBox(0.046, 0.0018, 0.03, 0.0005, 1);
    const solarPane = new THREE.PlaneGeometry(0.042, 0.026);
    solarPane.rotateX(-Math.PI / 2);
    const post = (h: number) => {
      const g = new THREE.CylinderGeometry(0.0013, 0.0013, h, 6, 1);
      g.translate(0, h / 2, 0);
      return g;
    };
    const antenna = new THREE.CylinderGeometry(0.0005, 0.0007, 0.03, 6, 1);
    antenna.translate(0, 0.015, 0);
    const antennaTip = new THREE.SphereGeometry(0.0013, 8, 6);

    // mâts, câble, haubans
    const masts = MASTS.map((m) => mastGeo(m.dir));
    const footing = roundedBox(0.026, 0.01, 0.026, 0.0016, 1);
    const eye = new THREE.TorusGeometry(0.0024, 0.0006, 6, 10);
    eye.rotateY(Math.PI / 2);
    const cable1 = tubeGeo(cablePts(A, T, 0.0045), 0.0011, 26, 5);
    const cable2 = tubeGeo(cablePts(T, B, 0.006), 0.0011, 26, 5);
    const guys = MASTS.flatMap((m) =>
      m.pegs.map(([px, pz]) => rodGeo(new THREE.Vector3(m.x, m.gy + FOOT_H + 0.1, m.z), new THREE.Vector3(px, groundY(px, pz) + 0.002, pz), 0.0005, 4)),
    );
    const pegs = MASTS.flatMap((m) =>
      m.pegs.map(([px, pz]) => {
        const g = new THREE.CylinderGeometry(0.0021, 0.0021, 0.012, 6, 1);
        g.rotateZ(m.dir * 0.35);
        g.translate(px, groundY(px, pz) + 0.001, pz);
        return g;
      }),
    );

    // chariot et colis
    const plate = roundedBox(0.019, 0.012, 0.0016, 0.0006, 1);
    const wheel = wheelGeo();
    const axle = new THREE.CylinderGeometry(0.0007, 0.0007, 0.0125, 6, 1);
    axle.rotateX(Math.PI / 2);
    const clevis = roundedBox(0.0052, 0.011, 0.0036, 0.0006, 1);
    const shackle = new THREE.TorusGeometry(0.0027, 0.0006, 6, 12);
    const sling = [-1, 1].map((s) => rodGeo(new THREE.Vector3(0, -0.0152, 0), new THREE.Vector3(s * 0.0115, PARCEL_TOP - PARCEL.h / 2 + BUCKLE_Y, 0), 0.0006, 5));
    const parcel = roundedBox(PARCEL.l, PARCEL.h, PARCEL.d, 0.0035, 2);
    const lid = roundedBox(PARCEL.l + 0.0006, 0.0075, PARCEL.d + 0.0006, 0.003, 2);
    const strap = strapRingGeometry(0.029, 0.029, 0.0036, 0.0006, 0.005);
    const buckle = roundedBox(0.0062, 0.0007, 0.0072, 0.0003, 1);
    const cross = crossGeometry(0.016, 0.0007);

    const V2 = (s: number) => new THREE.Vector2(s, s);
    const mats = {
      slab: new THREE.MeshStandardMaterial({ color: "#1d1f45", roughness: 0.45, metalness: 0.2, envMapIntensity: 0.9 }),
      brass: new THREE.MeshStandardMaterial({ color: COLORS.brass400, roughness: 0.27, metalness: 1, envMapIntensity: 1.6 }),
      terrain: new THREE.MeshStandardMaterial({ map: terrainTex ?? undefined, bumpMap: bump ?? undefined, bumpScale: 1.4, roughness: 0.96, metalness: 0, envMapIntensity: 0.5, color: "#d2c9bb" }),
      strata: new THREE.MeshStandardMaterial({ map: strata ?? undefined, color: "#cbc2b3", roughness: 0.95, metalness: 0, envMapIntensity: 0.4 }),
      waterBody: new THREE.MeshPhysicalMaterial({
        map: waterTex ?? undefined,
        normalMap: waterN ?? undefined,
        normalScale: V2(0.45),
        roughness: 0.2,
        metalness: 0,
        specularIntensity: 0.4,
        transparent: true,
        depthWrite: false,
      }),
      waterShine: new THREE.MeshPhysicalMaterial({
        color: "#000000",
        normalMap: waterN ?? undefined,
        normalScale: V2(0.3),
        roughness: 0.1,
        metalness: 0,
        specularIntensity: 0.4,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      waterFace: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, transparent: true, depthWrite: false, roughness: 0.2, metalness: 0, envMapIntensity: 0.5 }),
      foam: new THREE.MeshStandardMaterial({ color: "#ffffff", map: foam ?? undefined, transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.9, metalness: 0, envMapIntensity: 0.5 }),
      rock: new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.6 }),
      tuft: new THREE.MeshStandardMaterial({ color: "#ffffff", map: tuft ?? undefined, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.4 }),
      blob: new THREE.MeshBasicMaterial({ map: blob ?? undefined, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      plaster: new THREE.MeshStandardMaterial({ color: "#e4ddd0", map: plaster ?? undefined, bumpMap: plaster ?? undefined, bumpScale: 0.7, roughness: 0.93, metalness: 0, envMapIntensity: 0.55 }),
      plasterDark: new THREE.MeshStandardMaterial({ color: "#c9b18b", map: plaster ?? undefined, roughness: 0.95, metalness: 0, envMapIntensity: 0.5 }),
      trim: new THREE.MeshStandardMaterial({ color: "#e9dcc0", roughness: 0.8, metalness: 0, envMapIntensity: 0.5 }),
      roof: new THREE.MeshStandardMaterial({ color: "#5f5951", roughness: 0.92, metalness: 0.05, envMapIntensity: 0.5 }),
      concrete: new THREE.MeshStandardMaterial({ color: "#b0a99b", roughness: 0.95, metalness: 0, envMapIntensity: 0.5 }),
      door: new THREE.MeshStandardMaterial({ color: "#ffffff", map: door ?? undefined, roughness: 0.5, metalness: 0.05, envMapIntensity: 0.8 }),
      window: new THREE.MeshStandardMaterial({ color: "#ffffff", map: win ?? undefined, roughness: 0.4, metalness: 0.05, envMapIntensity: 0.9 }),
      solar: new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: solar ?? undefined, roughness: 0.25, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.1 }),
      alu: new THREE.MeshStandardMaterial({ color: "#aeb3b4", roughness: 0.4, metalness: 0.85, envMapIntensity: 1.2 }),
      steel: new THREE.MeshStandardMaterial({ color: "#8d9296", roughness: 0.42, metalness: 0.85, envMapIntensity: 1.2 }),
      cable: new THREE.MeshStandardMaterial({ color: "#3a3d42", roughness: 0.5, metalness: 0.6, envMapIntensity: 1 }),
      graphite: new THREE.MeshStandardMaterial({ color: "#2b2d32", roughness: 0.5, metalness: 0.35, envMapIntensity: 1.1 }),
      parcel: new THREE.MeshPhysicalMaterial({ color: "#f3efe3", roughness: 0.46, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 1 }),
      parcelLid: new THREE.MeshPhysicalMaterial({ color: "#ebe5d4", roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 1 }),
      strap: new THREE.MeshStandardMaterial({ color: COLORS.indigo700, roughness: 0.88, metalness: 0, envMapIntensity: 0.6 }),
      cross: new THREE.MeshStandardMaterial({ color: "#ffffff", map: patina ?? undefined, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.9 }),
    };

    return {
      terrain, skirts, waterSurf, waterFaces, slab, frame, rocks, tuftGeo, ground,
      plinth, walls, parapet, roof, doorFrame, doorLeaf, handle, knob, step, winFrame, winPane, sill, plaque, plusSign,
      solarFrame, solarPane, postA: post(0.016), postB: post(0.008), antenna, antennaTip,
      masts, footing, eye, cable1, cable2, guys, pegs,
      plate, wheel, axle, clevis, shackle, sling, parcel, lid, strap, buckle, cross,
      mats, waterN,
      textures: [patina, terrainTex, bump, strata, waterTex, waterN, foam, tuft, blob, plaster, door, win, solar],
    };
  });
  const m = k.mats;

  useFrame(({ clock }, dt) => {
    if (reducedMotion) return;
    if (k.waterN) k.waterN.offset.y += dt * 0.018; // le courant file vers l'avant
    const g = swingRef.current;
    if (g) {
      const t = clock.elapsedTime;
      g.rotation.z = 0.05 * Math.sin(t * 0.9);
      g.rotation.x = 0.03 * Math.sin(t * 0.63 + 1.2);
    }
  });

  const waterLift = explode * 0.045;
  const cableLift = explode * 0.085;
  const parcelY = PARCEL_TOP - PARCEL.h / 2;

  return (
    <group>
      {/* socle indigo, filet de laiton, bloc de terrain en coupe */}
      <mesh geometry={k.slab} material={m.slab} position={[0, SLAB / 2, 0]} castShadow />
      <mesh geometry={k.frame} material={m.brass} position={[0, SLAB, 0]} />
      <mesh geometry={k.terrain} material={m.terrain} />
      <mesh geometry={k.skirts} material={m.strata} />

      {/* eau : filet teinté, reflets additifs, coupe translucide sur les faces avant et arrière, écume des rochers */}
      <group position={[0, waterLift, 0]}>
        <mesh geometry={k.waterSurf} material={m.waterBody} renderOrder={1} />
        <mesh geometry={k.waterSurf} material={m.waterShine} renderOrder={2} />
        <mesh geometry={k.waterFaces} material={m.waterFace} renderOrder={1} />
        {ROCKS.filter((r) => r.foam).map((r) => (
          <mesh key={r.seed} geometry={k.ground} material={m.foam} position={[r.x, SLAB + WL + 0.0006, r.z]} rotation={[0, r.ry, 0]} scale={[r.r * 4.2, 1, r.r * 3.6]} renderOrder={3} />
        ))}
      </group>

      {/* rochers et herbes sèches */}
      {ROCKS.map((r, i) => (
        <mesh key={r.seed} geometry={k.rocks[i]} material={m.rock} position={[r.x, r.gy - (r.wet ? 0.004 : r.r * 0.3), r.z]} rotation={[0, r.ry, 0]} scale={[r.r * 1.25, r.sy, r.r * 0.95]} castShadow />
      ))}
      {TUFTS.map(([x, z, s, ry]) => (
        <mesh key={`${x}_${z}`} geometry={k.tuftGeo} material={m.tuft} position={[x, groundY(x, z) - 0.001, z]} rotation={[0, ry, 0]} scale={s} />
      ))}

      {/* dispensaire de l'autre rive */}
      <mesh geometry={k.ground} material={m.blob} position={[PAD.x - 0.006, BASE_Y + 0.0007, PAD.z - 0.008]} rotation={[0, YAW, 0]} scale={[0.14, 1, 0.12]} />
      <group position={[PAD.x, BASE_Y, PAD.z]} rotation={[0, YAW, 0]}>
        <mesh geometry={k.plinth} material={m.plasterDark} position={[0, 0.0035, 0]} />
        <mesh geometry={k.walls} material={m.plaster} position={[0, BH / 2, 0]} castShadow />
        <mesh geometry={k.parapet} material={m.plaster} position={[0, BH - 0.001, 0]} castShadow />
        <mesh geometry={k.roof} material={m.roof} position={[0, BH + 0.0006, 0]} />

        {/* façade sur la rivière (+X) : porte verdigris, plaque à croix, fenêtre à croisillons */}
        <group position={[BW / 2, 0, DOOR_Z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={k.doorFrame} material={m.trim} position={[0, DOOR_Y + DOOR_H / 2, -0.0002]} />
          <mesh geometry={k.doorLeaf} material={m.door} position={[0, DOOR_Y + DOOR_H / 2, 0.0006]} />
          <mesh geometry={k.handle} material={m.brass} position={[0.0055, DOOR_Y + DOOR_H / 2 - 0.002, 0.0026]} />
          <mesh geometry={k.knob} material={m.brass} position={[0.0055, DOOR_Y + DOOR_H / 2 + 0.0015, 0.0026]} />
          <mesh geometry={k.plaque} material={m.trim} position={[0, 0.0505, 0.0008]} />
          <mesh geometry={k.plusSign} material={m.cross} position={[0, 0.0505, 0.0016]} />
        </group>
        <mesh geometry={k.step} material={m.concrete} position={[BW / 2 + 0.0115, 0.00175, DOOR_Z]} />
        <group position={[BW / 2, 0, -0.0185]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={k.winFrame} material={m.trim} position={[0, 0.034, -0.0002]} />
          <mesh geometry={k.winPane} material={m.window} position={[0, 0.034, 0.0005]} />
        </group>
        <mesh geometry={k.sill} material={m.trim} position={[BW / 2 + 0.0022, 0.0252, -0.0185]} />

        {/* flanc (+Z) : seconde fenêtre */}
        <group position={[-0.012, 0, BD / 2]}>
          <mesh geometry={k.winFrame} material={m.trim} position={[0, 0.034, -0.0002]} />
          <mesh geometry={k.winPane} material={m.window} position={[0, 0.034, 0.0005]} />
        </group>

        {/* toit : panneau solaire incliné sur deux pieds, antenne */}
        <mesh geometry={k.postA} material={m.steel} position={[-0.013 - 0.008, BH + 0.0016, -0.004]} />
        <mesh geometry={k.postB} material={m.steel} position={[0.013 - 0.008, BH + 0.0016, -0.004]} />
        <group position={[-0.008, BH + 0.0016 + 0.012, -0.004]} rotation={[0, 0, -0.3]}>
          <mesh geometry={k.solarFrame} material={m.alu} castShadow />
          <mesh geometry={k.solarPane} material={m.solar} position={[0, 0.00095, 0]} />
        </group>
        <mesh geometry={k.antenna} material={m.steel} position={[0.028, BH + 0.0016, -0.018]} />
        <mesh geometry={k.antennaTip} material={m.brass} position={[0.028, BH + 0.0016 + 0.03, -0.018]} />
      </group>

      {/* mâts d'acier, ancrages béton, haubans */}
      {MASTS.map((mast, i) => (
        <group key={i}>
          <mesh geometry={k.footing} material={m.concrete} position={[mast.x, mast.gy + 0.001, mast.z]} />
          <mesh geometry={k.masts[i]} material={m.steel} position={[mast.x, mast.gy + FOOT_H, mast.z]} castShadow />
          <mesh geometry={k.eye} material={m.brass} position={[mast.x + mast.dir * ARM, mast.gy + ARM_Y - 0.0045, mast.z]} />
          <mesh geometry={k.ground} material={m.blob} position={[mast.x - 0.004, mast.gy + 0.0008, mast.z - 0.004]} scale={[0.05, 1, 0.05]} />
        </group>
      ))}
      {k.guys.map((g, i) => (
        <mesh key={`guy${i}`} geometry={g} material={m.cable} />
      ))}
      {k.pegs.map((g, i) => (
        <mesh key={`peg${i}`} geometry={g} material={m.steel} />
      ))}

      {/* câble, chariot et colis : se soulèvent ensemble en vue éclatée */}
      <group position={[0, cableLift, 0]}>
        <mesh geometry={k.cable1} material={m.cable} castShadow />
        <mesh geometry={k.cable2} material={m.cable} castShadow />
        <group position={[T.x, T.y, T.z]}>
          <group ref={swingRef}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh geometry={k.plate} material={m.steel} position={[0, 0.0035, s * 0.0045]} castShadow />
                <mesh geometry={k.wheel} material={m.alu} position={[s * 0.0062, 0.0047, 0]} />
                <mesh geometry={k.axle} material={m.brass} position={[s * 0.0062, 0.0047, 0]} />
              </group>
            ))}
            <mesh geometry={k.clevis} material={m.graphite} position={[0, -0.0045, 0]} />
            <mesh geometry={k.shackle} material={m.brass} position={[0, -0.0128, 0]} />
            {k.sling.map((g, i) => (
              <mesh key={i} geometry={g} material={m.strap} />
            ))}
            <group position={[0, parcelY, 0]}>
              <mesh geometry={k.parcel} material={m.parcel} castShadow />
              <mesh geometry={k.lid} material={m.parcelLid} position={[0, PARCEL.h / 2 - 0.00375 + 0.0002, 0]} castShadow />
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh geometry={k.strap} material={m.strap} position={[s * 0.0115, 0, 0]} castShadow />
                  <mesh geometry={k.buckle} material={m.brass} position={[s * 0.0115, 0.0155, 0]} />
                </group>
              ))}
              <mesh geometry={k.cross} material={m.cross} position={[0, 0, PARCEL.d / 2]} />
              <mesh geometry={k.cross} material={m.cross} position={[0, 0, -PARCEL.d / 2]} rotation={[0, Math.PI, 0]} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
